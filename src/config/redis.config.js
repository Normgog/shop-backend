function positiveInteger(value, fallback, name) {
  const number = Number(value || fallback);

  if (!Number.isSafeInteger(number) || number < 1) {
    throw new Error(`${name} must be a positive integer`);
  }

  return number;
}

export function buildRedisOptions(env = process.env) {
  return {
    ...(env.REDIS_URL
      ? { url: env.REDIS_URL }
      : {
          socket: {
            host: env.REDIS_HOST || 'localhost',
            port: positiveInteger(env.REDIS_PORT, 6379, 'REDIS_PORT'),
          },
        }),
    disableOfflineQueue: true,
  };
}

export function readCacheTtl(env = process.env) {
  return positiveInteger(env.CACHE_TTL_SECONDS, 90, 'CACHE_TTL_SECONDS');
}
