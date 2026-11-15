import { createHash, randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { createClient } from 'redis';
import { buildCachePrefix, buildRedisOptions, readCacheTtl } from '../../config/redis.config';

@Injectable()
export class CacheService {
  constructor() {
    this.logger = new Logger(CacheService.name);
    this.ttl = readCacheTtl();
    this.prefix = buildCachePrefix();
    this.client = createClient(buildRedisOptions());
    this.client.on('error', () => this.logger.warn('Redis connection error'));
  }

  async onModuleInit() {
    await this.client.connect();
  }

  async onModuleDestroy() {
    if (this.client.isOpen) {
      await this.client.close();
    }
  }

  versionKey(namespace) {
    return `${this.prefix}:${namespace}:version`;
  }

  async remember(namespace, parameters, load) {
    const versionKey = this.versionKey(namespace);

    // NX lets concurrent readers agree on the same initial generation.
    // UUIDs also prevent old pages becoming visible if the version is evicted.
    await this.client.set(versionKey, randomUUID(), { NX: true });
    const version = await this.client.get(versionKey);

    if (version === null) {
      return load();
    }

    const digest = createHash('sha256')
      .update(JSON.stringify(parameters))
      .digest('hex');
    const key = `${this.prefix}:${namespace}:${version}:${digest}`;
    const cached = await this.client.get(key);

    if (cached !== null) {
      try {
        return JSON.parse(cached);
      } catch (error) {
        if (!(error instanceof SyntaxError)) {
          throw error;
        }
        await this.client.del(key);
      }
    }

    const value = await load();
    await this.client.set(key, JSON.stringify(value), { EX: this.ttl });
    return value;
  }

  async invalidate(namespace) {
    // All pages become unreachable at once. An older in-flight SQL query can
    // only populate its old generation; its pages expire naturally by TTL.
    await this.client.set(this.versionKey(namespace), randomUUID());
  }
}
