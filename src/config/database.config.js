import path from 'node:path';

/**
 * TypeORM expects glob patterns with forward slashes, but `path.join`
 * returns backslashes on Windows.
 */
function toGlobPath(filePath) {
  return filePath.split(path.sep).join('/');
}

function read(env, key, fallback) {
  const value = env[key];
  return value === undefined || value === '' ? fallback : value;
}

/**
 * Builds TypeORM options from environment variables.
 * The same function is used by NestJS and by the TypeORM CLI
 * (`src/database/data-source.js`), so the settings never diverge.
 */
export function buildDatabaseOptions(env = process.env) {
  const nodeEnv = read(env, 'NODE_ENV', 'development');

  return {
    type: 'postgres',
    host: read(env, 'POSTGRES_HOST', 'localhost'),
    port: Number(read(env, 'POSTGRES_PORT', 5432)),
    username: read(env, 'POSTGRES_USER', 'shop'),
    password: read(env, 'POSTGRES_PASSWORD', 'shop_password'),
    database: read(env, 'POSTGRES_DB', 'shop_db'),
    entities: [toGlobPath(path.join(__dirname, '..', '**', '*.entity.js'))],
    migrations: [
      toGlobPath(path.join(__dirname, '..', 'database', 'migrations', '*.js')),
    ],
    synchronize: false,
    logging: nodeEnv === 'development' ? ['error', 'warn'] : ['error'],
  };
}
