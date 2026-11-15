import { EntitySchema } from 'typeorm';

export const CartItem = new EntitySchema({
  name: 'CartItem',
  tableName: 'cart_items',
  columns: {
    id: {
      type: 'uuid',
      primary: true,
      default: () => 'gen_random_uuid()',
    },
    cartId: {
      type: 'uuid',
      name: 'cart_id',
    },
    productId: {
      type: 'uuid',
      name: 'product_id',
    },
    quantity: {
      type: 'integer',
      default: 1,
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
