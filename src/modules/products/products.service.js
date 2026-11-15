import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CacheService } from '../cache/cache.service';
import { Product } from './entities/product.entity';

const SORT_COLUMNS = {
  price: 'product.price',
  title: 'product.title',
};

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) productsRepository,
    @Inject(CacheService) cacheService,
  ) {
    this.productsRepository = productsRepository;
    this.cacheService = cacheService;
  }

  /**
   * All filtering, sorting and pagination happen in PostgreSQL.
   * The full products table is never loaded into memory.
   */
  async findAll(query) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;

    if (
      query.min_price !== undefined &&
      query.max_price !== undefined &&
      query.min_price > query.max_price
    ) {
      throw new BadRequestException(
        'min_price must be less than or equal to max_price',
      );
    }

    // Fixed field order and explicit defaults make equivalent query strings
    // share a key, regardless of parameter order or omitted defaults.
    const parameters = {
      page,
      limit,
      search: query.search?.trim() || undefined,
      min_price: query.min_price,
      max_price: query.max_price,
      min_rating: query.min_rating,
      sort_by: query.sort_by ?? 'created_at',
      order: query.order ?? (query.sort_by ? 'asc' : 'desc'),
    };

    return this.cacheService.remember('products', parameters, () =>
      this.findUncached(parameters),
    );
  }

  async findUncached(query) {
    const { page, limit } = query;
    const queryBuilder = this.productsRepository.createQueryBuilder('product');

    const search = query.search?.trim();

    if (search) {
      queryBuilder.andWhere(
        '(product.title ILIKE :search OR product.description ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (query.min_price !== undefined) {
      queryBuilder.andWhere('product.price >= :minPrice', {
        minPrice: query.min_price,
      });
    }

    if (query.max_price !== undefined) {
      queryBuilder.andWhere('product.price <= :maxPrice', {
        maxPrice: query.max_price,
      });
    }

    if (query.min_rating !== undefined) {
      queryBuilder.andWhere('product.rating >= :minRating', {
        minRating: query.min_rating,
      });
    }

    const sortColumn = SORT_COLUMNS[query.sort_by] ?? 'product.createdAt';
    const sortOrder = (
      query.order ?? (query.sort_by ? 'asc' : 'desc')
    ).toUpperCase();

    queryBuilder
      .orderBy(sortColumn, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [items, totalItems] = await queryBuilder.getManyAndCount();

    return {
      items,
      meta: {
        total_items: totalItems,
        total_pages: totalItems === 0 ? 0 : Math.ceil(totalItems / limit),
        current_page: page,
        limit,
      },
    };
  }

  async findOne(id) {
    const product = await this.productsRepository.findOneBy({ id });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return product;
  }

  async create(dto) {
    const product = this.productsRepository.create(dto);
    const saved = await this.productsRepository.save(product);
    await this.cacheService.invalidate('products');
    return saved;
  }

  async update(id, dto) {
    const product = await this.findOne(id);

    // DTO classes declare every optional field, so omitted fields are
    // present with the value `undefined`. Copy only values that were sent.
    for (const [field, value] of Object.entries(dto)) {
      if (value !== undefined) {
        product[field] = value;
      }
    }

    const saved = await this.productsRepository.save(product);
    await this.cacheService.invalidate('products');
    return saved;
  }

  async remove(id) {
    const product = await this.findOne(id);

    await this.productsRepository.remove(product);
    await this.cacheService.invalidate('products');

    return { deleted: true, id };
  }
}
