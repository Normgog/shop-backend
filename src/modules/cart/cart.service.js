import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In } from 'typeorm';
import { Product } from '../products/entities/product.entity';
import { PromoCodesService } from '../promo-codes/promo-codes.service';
import { CartItem } from './entities/cart-item.entity';
import { Cart } from './entities/cart.entity';

function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart) cartsRepository,
    @InjectRepository(CartItem) cartItemsRepository,
    @InjectRepository(Product) productsRepository,
    @Inject(PromoCodesService) promoCodesService,
  ) {
    this.cartsRepository = cartsRepository;
    this.cartItemsRepository = cartItemsRepository;
    this.productsRepository = productsRepository;
    this.promoCodesService = promoCodesService;
  }

  findCart(userId) {
    return this.cartsRepository.findOneBy({ userId });
  }

  findCartForUpdate(manager, userId) {
    // Serialize all changes to a user's cart, including adding a new item.
    return manager.findOne(Cart, {
      where: { userId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  async getOrCreateCartForUpdate(manager, userId) {
    const cart = await this.findCartForUpdate(manager, userId);
    if (cart) return cart;

    // Another transaction may create the first cart after our lookup.
    await manager.query(
      'INSERT INTO carts (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING',
      [userId],
    );
    return this.findCartForUpdate(manager, userId);
  }

  async findProductForStockCheck(manager, id) {
    // Keep the checked stock valid until the cart change commits.
    const product = await manager.findOne(Product, {
      where: { id },
      lock: { mode: 'pessimistic_read' },
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async getCart(userId) {
    const cart = await this.findCart(userId);
    return this.buildCartResponse(cart);
  }

  async addItem(userId, dto) {
    const cart = await this.cartsRepository.manager.transaction(async (manager) => {
      const cart = await this.getOrCreateCartForUpdate(manager, userId);
      const product = await this.findProductForStockCheck(manager, dto.productId);
      const key = { cartId: cart.id, productId: product.id };
      const existingItem = await manager.findOneBy(CartItem, key);
      const quantity = (existingItem?.quantity ?? 0) + (dto.quantity ?? 1);

      this.assertStock(product, quantity);

      const item = existingItem ?? manager.create(CartItem, key);
      item.quantity = quantity;
      await manager.save(CartItem, item);
      return cart;
    });

    return this.buildCartResponse(cart);
  }

  async updateItem(userId, itemId, dto) {
    const cart = await this.cartsRepository.manager.transaction(async (manager) => {
      const { cart, item } = await this.findCartItemForUpdate(manager, userId, itemId);
      const product = await this.findProductForStockCheck(manager, item.productId);
      this.assertStock(product, dto.quantity);

      item.quantity = dto.quantity;
      await manager.save(CartItem, item);
      return cart;
    });

    return this.buildCartResponse(cart);
  }

  async removeItem(userId, itemId) {
    const cart = await this.cartsRepository.manager.transaction(async (manager) => {
      const { cart, item } = await this.findCartItemForUpdate(manager, userId, itemId);
      await manager.remove(CartItem, item);
      return cart;
    });
    return this.buildCartResponse(cart);
  }

  async findCartItemForUpdate(manager, userId, itemId) {
    const cart = await this.findCartForUpdate(manager, userId);

    if (!cart) {
      throw new NotFoundException('Cart item not found');
    }

    const item = await manager.findOneBy(CartItem, {
      id: itemId,
      cartId: cart.id,
    });

    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    return { cart, item };
  }

  async applyPromo(userId, code) {
    const promo = await this.promoCodesService.findActiveByCode(code);

    if (!promo) {
      throw new BadRequestException('Promo code is invalid or inactive');
    }

    const cart = await this.buildCartResponse(await this.findCart(userId));
    const discountAmount = roundMoney(
      (cart.subtotal * promo.discountPercentage) / 100,
    );

    return {
      cart,
      promo: {
        code: promo.code,
        discount_percentage: promo.discountPercentage,
      },
      subtotal: cart.subtotal,
      discount_amount: discountAmount,
      total: roundMoney(cart.subtotal - discountAmount),
    };
  }

  async buildCartResponse(cart) {
    if (!cart) {
      return {
        id: null,
        items: [],
        total_quantity: 0,
        subtotal: 0,
        total: 0,
      };
    }

    const items = await this.cartItemsRepository.find({
      where: { cartId: cart.id },
      order: { createdAt: 'ASC' },
    });
    const productIds = [...new Set(items.map((item) => item.productId))];
    const products =
      productIds.length === 0
        ? []
        : await this.productsRepository.findBy({ id: In(productIds) });
    const productsById = new Map(
      products.map((product) => [product.id, product]),
    );

    const responseItems = items.flatMap((item) => {
      const product = productsById.get(item.productId);

      if (!product) {
        return [];
      }

      return [
        {
          id: item.id,
          productId: item.productId,
          quantity: item.quantity,
          product: {
            id: product.id,
            title: product.title,
            price: product.price,
            images: product.images,
            stockQuantity: product.stockQuantity,
          },
          line_total: roundMoney(product.price * item.quantity),
        },
      ];
    });

    const subtotal = roundMoney(
      responseItems.reduce((sum, item) => sum + item.line_total, 0),
    );

    return {
      id: cart.id,
      items: responseItems,
      total_quantity: responseItems.reduce(
        (sum, item) => sum + item.quantity,
        0,
      ),
      subtotal,
      total: subtotal,
    };
  }

  assertStock(product, quantity) {
    if (quantity > product.stockQuantity) {
      throw new BadRequestException(
        `Only ${product.stockQuantity} item(s) of "${product.title}" are in stock`,
      );
    }
  }
}
