import 'reflect-metadata';
import { config as loadEnv } from 'dotenv';
import { DataSource } from 'typeorm';
import { buildDatabaseOptions } from '../config/database.config';

// Used by the TypeORM CLI (migrations). NestJS loads `.env` itself
// through `ConfigModule`, but the CLI runs outside of NestJS.
loadEnv({ quiet: true });

// The TypeORM CLI requires exactly one DataSource export in this file.
const dataSource = new DataSource(buildDatabaseOptions(process.env, { preferDirect: true }));

export default dataSource;
