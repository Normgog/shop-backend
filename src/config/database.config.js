import path from 'node:path';
import { buildPostgresClientOptions } from './postgres.config';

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
export function buildDatabaseOptions(env = process.env, options = {}) {
  const nodeEnv = read(env, 'NODE_ENV', 'development');
  const connection = buildPostgresClientOptions(env, options);

  return {
    type: 'postgres',
    host: connection.host,
    port: connection.port,
    username: connection.user,
    password: connection.password,
    database: connection.database,
    ssl: connection.ssl,
    connectTimeoutMS: connection.connectionTimeoutMillis,
    poolSize: 5,
    extra: {
      enableChannelBinding: connection.enableChannelBinding,
      ...(connection.stream ? { stream: connection.stream } : {}),
    },
    entities: [toGlobPath(path.join(__dirname, '..', '**', '*.entity.js'))],
    migrations: [
      toGlobPath(path.join(__dirname, '..', 'database', 'migrations', '*.js')),
    ],
    synchronize: false,
    logging: nodeEnv === 'development' ? ['error', 'warn'] : ['error'],
  };
}
