import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Product } from './entities/product.entity';

const SORT_COLUMNS = {
  price: 'product.price',
  title: 'product.title',
};

@Injectable()
export class ProductsService {
  constructor(@InjectRepository(Product) productsRepository) {
    this.productsRepository = productsRepository;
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

  create(dto) {
    const product = this.productsRepository.create(dto);
    return this.productsRepository.save(product);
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

    return this.productsRepository.save(product);
  }

  async remove(id) {
    const product = await this.findOne(id);

    await this.productsRepository.remove(product);

    return { deleted: true, id };
  }
}
