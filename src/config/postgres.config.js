import { createPostgresSocket } from './postgres-socket';

function parseDatabaseUrl(value, name) {
  try {
    const url = new URL(value);
    if (!['postgres:', 'postgresql:'].includes(url.protocol) ||
        !url.hostname || !url.username || url.pathname.length < 2 || url.hash) {
      throw new Error();
    }
    if (url.searchParams.get('sslmode') === 'disable') {
      throw new Error();
    }
    return {
      host: url.hostname.replace(/^\[|\]$/g, ''),
      port: Number(url.port || 5432),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: decodeURIComponent(url.pathname.slice(1)),
      ssl: { rejectUnauthorized: true },
      enableChannelBinding: url.searchParams.get('channel_binding') !== 'disable',
      stream: createPostgresSocket,
    };
  } catch {
    // URL/parser errors can include the original URL and its password.
    throw new Error(`${name} must be a valid PostgreSQL URL with TLS enabled`);
  }
}

function identity(connection) {
  return `${connection.host.replace(/-pooler(?=\.)/, '')}:${connection.port}/${connection.database}`;
}

export function buildPostgresClientOptions(env = process.env, { preferDirect = false } = {}) {
  const directValue = env.DATABASE_URL?.trim();
  const pooledValue = env.DATABASE_URL_POOLED?.trim();
  const direct = directValue ? parseDatabaseUrl(directValue, 'DATABASE_URL') : null;
  const pooled = pooledValue ? parseDatabaseUrl(pooledValue, 'DATABASE_URL_POOLED') : null;

  if (direct && pooled && identity(direct) !== identity(pooled)) {
    throw new Error('DATABASE_URL and DATABASE_URL_POOLED must point to the same database');
  }
  if (preferDirect && pooled && !direct) {
    throw new Error('DATABASE_URL is required for migrations and seed when using Neon');
  }
  const connection = preferDirect ? direct : (pooled || direct);
  if (preferDirect && connection?.host.includes('-pooler.')) {
    throw new Error('DATABASE_URL must use a direct endpoint for migrations and seed');
  }

  // No URLs: retain the local PostgreSQL/Docker configuration.
  return {
    ...(connection || {
      host: env.POSTGRES_HOST || 'localhost',
      port: Number(env.POSTGRES_PORT || 5432),
      user: env.POSTGRES_USER || 'shop',
      password: env.POSTGRES_PASSWORD || 'shop_password',
      database: env.POSTGRES_DB || 'shop_db',
      ssl: false,
    }),
    connectionTimeoutMillis: 10000,
  };
}
