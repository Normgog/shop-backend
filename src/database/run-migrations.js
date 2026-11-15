import 'reflect-metadata';
import { config as loadEnv } from 'dotenv';
import dataSource from './data-source';

// Docker runs this file before starting NestJS, so a fresh database gets
// its schema automatically. TypeORM skips migrations that already ran.
loadEnv({ quiet: true });

async function main() {
  await dataSource.initialize();

  try {
    await dataSource.runMigrations();
    console.log('Database migrations are up to date.');
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error) => {
  console.error('Migration run failed:', error);
  process.exitCode = 1;
});
