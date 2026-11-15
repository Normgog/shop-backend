import { EntitySchema } from 'typeorm';

/**
 * Product entity. Price is returned from PostgreSQL as a string,
 * so the transformer converts it to a number for the API.
 */
export const Product = new EntitySchema({
  name: 'Product',
  tableName: 'products',
  columns: {
    id: {
      type: 'uuid',
      primary: true,
      default: () => 'gen_random_uuid()',
    },
    title: {
      type: 'varchar',
      length: 255,
    },
    description: {
      type: 'text',
    },
    price: {
      type: 'numeric',
      precision: 10,
      scale: 2,
      transformer: {
        to: (value) => value,
        from: (value) => (value === null ? null : Number(value)),
      },
    },
    rating: {
      type: 'float',
      default: 0,
    },
    images: {
      type: 'text',
      array: true,
    },
    stockQuantity: {
      type: 'integer',
      name: 'stock_quantity',
      default: 0,
    },
    createdAt: {
      type: 'timestamptz',
      name: 'created_at',
      createDate: true,
    },
    updatedAt: {
      type: 'timestamptz',
      name: 'updated_at',
      updateDate: true,
    },
  },
});
