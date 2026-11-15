import { EntitySchema } from 'typeorm';

export const Cart = new EntitySchema({
  name: 'Cart',
  tableName: 'carts',
  columns: {
    id: {
      type: 'uuid',
      primary: true,
      default: () => 'gen_random_uuid()',
    },
    userId: {
      type: 'uuid',
      name: 'user_id',
      unique: true,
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
