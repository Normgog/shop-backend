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

  async getOrCreateCart(userId) {
    const existingCart = await this.findCart(userId);

    if (existingCart) {
      return existingCart;
    }

    const cart = this.cartsRepository.create({ userId });
    return this.cartsRepository.save(cart);
  }

  async getCart(userId) {
    const cart = await this.findCart(userId);
    return this.buildCartResponse(cart);
  }

  async addItem(userId, dto) {
    const product = await this.productsRepository.findOneBy({
      id: dto.productId,
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const cart = await this.getOrCreateCart(userId);
    const quantity = dto.quantity ?? 1;
    const existingItem = await this.cartItemsRepository.findOneBy({
      cartId: cart.id,
      productId: product.id,
    });
    const nextQuantity = (existingItem?.quantity ?? 0) + quantity;

    this.assertStock(product, nextQuantity);

    if (existingItem) {
      existingItem.quantity = nextQuantity;
      await this.cartItemsRepository.save(existingItem);
    } else {
      await this.cartItemsRepository.save(
        this.cartItemsRepository.create({
          cartId: cart.id,
          productId: product.id,
          quantity,
        }),
      );
    }

    return this.buildCartResponse(cart);
  }

  async updateItem(userId, itemId, dto) {
    const cart = await this.findCart(userId);

    if (!cart) {
      throw new NotFoundException('Cart item not found');
    }

    const item = await this.cartItemsRepository.findOneBy({
      id: itemId,
      cartId: cart.id,
    });

    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    const product = await this.productsRepository.findOneBy({
      id: item.productId,
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    this.assertStock(product, dto.quantity);

    item.quantity = dto.quantity;
    await this.cartItemsRepository.save(item);

    return this.buildCartResponse(cart);
  }

  async removeItem(userId, itemId) {
    const cart = await this.findCart(userId);

    if (!cart) {
      throw new NotFoundException('Cart item not found');
    }

    const item = await this.cartItemsRepository.findOneBy({
      id: itemId,
      cartId: cart.id,
    });

    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    await this.cartItemsRepository.remove(item);

    return this.buildCartResponse(cart);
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
