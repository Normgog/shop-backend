/**
 * Creates the `users` table.
 *
 * Migrations are written by hand (not generated) because the project
 * uses Babel: TypeORM would generate TypeScript files.
 */
export class CreateUsersTable1794149406825 {
  name = 'CreateUsersTable1794149406825';

  async up(queryRunner) {
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "email" character varying(255) NOT NULL,
        "password_hash" character varying(255) NOT NULL,
        "first_name" character varying(100),
        "last_name" character varying(100),
        "phone" character varying(30),
        "role" character varying(20) NOT NULL DEFAULT 'customer',
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "CHK_users_role" CHECK ("role" IN ('customer', 'admin'))
      )
    `);
  }

  async down(queryRunner) {
    await queryRunner.query('DROP TABLE "users"');
  }
}
