import 'reflect-metadata';
import { config as loadEnv } from 'dotenv';
import bcrypt from 'bcryptjs';
import dataSource from '../data-source';
import { Product } from '../../modules/products/entities/product.entity';
import { PromoCode } from '../../modules/promo-codes/entities/promo-code.entity';
import { User } from '../../modules/users/entities/user.entity';
import { CacheService } from '../../modules/cache/cache.service';
import { getSeedProducts } from './catalog';

loadEnv({ quiet: true });

const BCRYPT_ROUNDS = 10;
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL ?? 'admin@example.com')
  .trim()
  .toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'admin12345';

const PRODUCTS = getSeedProducts();

async function seedAdmin(usersRepository) {
  const existingAdmin = await usersRepository.findOneBy({
    email: ADMIN_EMAIL,
  });

  if (existingAdmin) {
    if (existingAdmin.role !== 'admin') {
      existingAdmin.role = 'admin';
      await usersRepository.save(existingAdmin);
    }

    return false;
  }

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_ROUNDS);

  await usersRepository.save(
    usersRepository.create({
      email: ADMIN_EMAIL,
      passwordHash,
      firstName: 'Shop',
      lastName: 'Admin',
      role: 'admin',
    }),
  );

  return true;
}

async function seedPromoCode(promoCodeRepository) {
  const existingPromoCode = await promoCodeRepository.findOneBy({
    code: 'SAVE10',
  });

  if (existingPromoCode) {
    return false;
  }

  await promoCodeRepository.save(
    promoCodeRepository.create({
      code: 'SAVE10',
      discountPercentage: 10,
      isActive: true,
    }),
  );

  return true;
}

async function seedProducts(productsRepository) {
  let created = 0;
  let updated = 0;

  for (const product of PRODUCTS) {
    const existingProduct = await productsRepository.findOneBy({
      title: product.title,
    });

    if (!existingProduct) {
      await productsRepository.save(productsRepository.create(product));
      created += 1;
    } else if (JSON.stringify(existingProduct.images) !== JSON.stringify(product.images)) {
      await productsRepository.update(existingProduct.id, { images: product.images });
      updated += 1;
    }
  }

  return { created, updated };
}

async function main() {
  const cache = new CacheService();
  await dataSource.initialize();

  try {
    await cache.onModuleInit();
    const adminCreated = await seedAdmin(dataSource.getRepository(User));
    const promoCreated = await seedPromoCode(
      dataSource.getRepository(PromoCode),
    );
    const products = await seedProducts(
      dataSource.getRepository(Product),
    );

    if (products.created || products.updated) {
      await cache.invalidate('products');
    }

    console.log(`Admin (${ADMIN_EMAIL}): ${adminCreated ? 'created' : 'exists'}`);
    console.log(`Promo code SAVE10: ${promoCreated ? 'created' : 'exists'}`);
    console.log(`Products created: ${products.created}, images updated: ${products.updated}`);
    console.log('Seed completed successfully.');
  } finally {
    await cache.onModuleDestroy();
    await dataSource.destroy();
  }
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
});
