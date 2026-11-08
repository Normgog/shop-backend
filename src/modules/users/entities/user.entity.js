import { EntitySchema } from 'typeorm';

/**
 * User entity described with `EntitySchema` instead of decorators,
 * because the project is written in plain JavaScript.
 */
export const User = new EntitySchema({
  name: 'User',
  tableName: 'users',
  columns: {
    id: {
      type: 'uuid',
      primary: true,
      default: () => 'gen_random_uuid()',
    },
    email: {
      type: 'varchar',
      length: 255,
      unique: true,
    },
    passwordHash: {
      type: 'varchar',
      length: 255,
      name: 'password_hash',
    },
    firstName: {
      type: 'varchar',
      length: 100,
      name: 'first_name',
      nullable: true,
    },
    lastName: {
      type: 'varchar',
      length: 100,
      name: 'last_name',
      nullable: true,
    },
    phone: {
      type: 'varchar',
      length: 30,
      nullable: true,
    },
    role: {
      type: 'varchar',
      length: 20,
      default: 'customer',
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
