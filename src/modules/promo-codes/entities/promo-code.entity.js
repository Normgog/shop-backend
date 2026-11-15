import { EntitySchema } from 'typeorm';

export const PromoCode = new EntitySchema({
  name: 'PromoCode',
  tableName: 'promo_codes',
  columns: {
    id: {
      type: 'uuid',
      primary: true,
      default: () => 'gen_random_uuid()',
    },
    code: {
      type: 'varchar',
      length: 50,
      unique: true,
    },
    discountPercentage: {
      type: 'integer',
      name: 'discount_percentage',
    },
    isActive: {
      type: 'boolean',
      name: 'is_active',
      default: true,
    },
    createdAt: {
      type: 'timestamptz',
      name: 'created_at',
      createDate: true,
    },
  },
});
