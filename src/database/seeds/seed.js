import 'reflect-metadata';
import { config as loadEnv } from 'dotenv';
import bcrypt from 'bcryptjs';
import dataSource from '../data-source';
import { Product } from '../../modules/products/entities/product.entity';
import { PromoCode } from '../../modules/promo-codes/entities/promo-code.entity';
import { User } from '../../modules/users/entities/user.entity';

loadEnv({ quiet: true });

const BCRYPT_ROUNDS = 10;
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL ?? 'admin@example.com')
  .trim()
  .toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'admin12345';

const PRODUCTS = [
  {
    title: 'Aurora X Smartphone',
    description:
      'A compact smartphone with a bright OLED display, a fast processor and all-day battery life.',
    price: 59990,
    rating: 4.8,
    images: [
      'https://picsum.photos/seed/aurora-x-1/800/600',
      'https://picsum.photos/seed/aurora-x-2/800/600',
      'https://picsum.photos/seed/aurora-x-3/800/600',
    ],
    stockQuantity: 15,
  },
  {
    title: 'Vector 14 Laptop',
    description:
      'A lightweight laptop for study and work with a 14-inch screen, 16 GB RAM and an SSD.',
    price: 84990,
    rating: 4.7,
    images: [
      'https://picsum.photos/seed/vector-14-1/800/600',
      'https://picsum.photos/seed/vector-14-2/800/600',
      'https://picsum.photos/seed/vector-14-3/800/600',
    ],
    stockQuantity: 8,
  },
  {
    title: 'Pulse Air Headphones',
    description:
      'Wireless over-ear headphones with active noise cancellation and a comfortable fit.',
    price: 12990,
    rating: 4.5,
    images: [
      'https://picsum.photos/seed/pulse-air-1/800/600',
      'https://picsum.photos/seed/pulse-air-2/800/600',
      'https://picsum.photos/seed/pulse-air-3/800/600',
    ],
    stockQuantity: 24,
  },
  {
    title: 'Orbit S Smart Watch',
    description:
      'A smart watch with heart-rate tracking, sleep monitoring and a five-day battery.',
    price: 19990,
    rating: 4.3,
    images: [
      'https://picsum.photos/seed/orbit-s-1/800/600',
      'https://picsum.photos/seed/orbit-s-2/800/600',
      'https://picsum.photos/seed/orbit-s-3/800/600',
    ],
    stockQuantity: 18,
  },
  {
    title: 'KeyPro Mechanical Keyboard',
    description:
      'A compact mechanical keyboard with hot-swappable switches and a detachable USB-C cable.',
    price: 8990,
    rating: 4.6,
    images: [
      'https://picsum.photos/seed/keypro-1/800/600',
      'https://picsum.photos/seed/keypro-2/800/600',
      'https://picsum.photos/seed/keypro-3/800/600',
    ],
    stockQuantity: 30,
  },
  {
    title: 'ClearView 27 Monitor',
    description:
      'A 27-inch QHD monitor with thin bezels, a height-adjustable stand and USB-C charging.',
    price: 32990,
    rating: 4.4,
    images: [
      'https://picsum.photos/seed/clearview-27-1/800/600',
      'https://picsum.photos/seed/clearview-27-2/800/600',
      'https://picsum.photos/seed/clearview-27-3/800/600',
    ],
    stockQuantity: 11,
  },
  {
    title: 'Urban 22 Backpack',
    description:
      'A water-resistant backpack with a padded laptop compartment and a hidden security pocket.',
    price: 4990,
    rating: 4.2,
    images: [
      'https://picsum.photos/seed/urban-22-1/800/600',
      'https://picsum.photos/seed/urban-22-2/800/600',
      'https://picsum.photos/seed/urban-22-3/800/600',
    ],
    stockQuantity: 40,
  },
  {
    title: 'BrewLab Coffee Grinder',
    description:
      'A compact electric coffee grinder with 20 grind settings for espresso and filter coffee.',
    price: 6990,
    rating: 4.1,
    images: [
      'https://picsum.photos/seed/brewlab-1/800/600',
      'https://picsum.photos/seed/brewlab-2/800/600',
      'https://picsum.photos/seed/brewlab-3/800/600',
    ],
    stockQuantity: 22,
  },
];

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

  for (const product of PRODUCTS) {
    const existingProduct = await productsRepository.findOneBy({
      title: product.title,
    });

    if (!existingProduct) {
      await productsRepository.save(productsRepository.create(product));
      created += 1;
    }
  }

  return created;
}

async function main() {
  await dataSource.initialize();

  try {
    const adminCreated = await seedAdmin(dataSource.getRepository(User));
    const promoCreated = await seedPromoCode(
      dataSource.getRepository(PromoCode),
    );
    const productsCreated = await seedProducts(
      dataSource.getRepository(Product),
    );

    console.log(`Admin (${ADMIN_EMAIL}): ${adminCreated ? 'created' : 'exists'}`);
    console.log(`Promo code SAVE10: ${promoCreated ? 'created' : 'exists'}`);
    console.log(`Products created: ${productsCreated}`);
    console.log('Seed completed successfully.');
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
});
