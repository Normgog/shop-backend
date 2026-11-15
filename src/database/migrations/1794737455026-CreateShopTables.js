/**
 * Creates the catalog, cart and promo-code tables.
 *
 * `products` goes first because `cart_items` references it.
 */
export class CreateShopTables1794737455026 {
  name = 'CreateShopTables1794737455026';

  async up(queryRunner) {
    await queryRunner.query(`
      CREATE TABLE "products" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "title" character varying(255) NOT NULL,
        "description" text NOT NULL,
        "price" numeric(10, 2) NOT NULL,
        "rating" double precision NOT NULL DEFAULT 0,
        "images" text[] NOT NULL DEFAULT '{}',
        "stock_quantity" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_products_id" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_products_price" CHECK ("price" >= 0),
        CONSTRAINT "CHK_products_rating" CHECK ("rating" >= 0 AND "rating" <= 5),
        CONSTRAINT "CHK_products_stock" CHECK ("stock_quantity" >= 0)
      )
    `);

    await queryRunner.query(
      'CREATE INDEX "IDX_products_title" ON "products" ("title")',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_products_price" ON "products" ("price")',
    );

    await queryRunner.query(`
      CREATE TABLE "promo_codes" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" character varying(50) NOT NULL,
        "discount_percentage" integer NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_promo_codes_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_promo_codes_code" UNIQUE ("code"),
        CONSTRAINT "CHK_promo_codes_discount" CHECK (
          "discount_percentage" > 0 AND "discount_percentage" <= 100
        )
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "carts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_carts_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_carts_user_id" UNIQUE ("user_id"),
        CONSTRAINT "FK_carts_user" FOREIGN KEY ("user_id")
          REFERENCES "users" ("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "cart_items" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "cart_id" uuid NOT NULL,
        "product_id" uuid NOT NULL,
        "quantity" integer NOT NULL DEFAULT 1,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_cart_items_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_cart_items_cart_product" UNIQUE ("cart_id", "product_id"),
        CONSTRAINT "CHK_cart_items_quantity" CHECK ("quantity" > 0),
        CONSTRAINT "FK_cart_items_cart" FOREIGN KEY ("cart_id")
          REFERENCES "carts" ("id") ON DELETE CASCADE,
        CONSTRAINT "FK_cart_items_product" FOREIGN KEY ("product_id")
          REFERENCES "products" ("id") ON DELETE CASCADE
      )
    `);
  }

  async down(queryRunner) {
    await queryRunner.query('DROP TABLE "cart_items"');
    await queryRunner.query('DROP TABLE "carts"');
    await queryRunner.query('DROP TABLE "promo_codes"');
    await queryRunner.query('DROP TABLE "products"');
  }
}
