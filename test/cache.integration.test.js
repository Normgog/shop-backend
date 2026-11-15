const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const { test } = require('node:test');
require('dotenv').config({ quiet: true });
const { CacheService } = require('../dist/modules/cache/cache.service');

test('Redis cache', async (t) => {
  const cache = new CacheService();
  const prefix = `test-${randomUUID()}`;
  await cache.onModuleInit();
  t.after(async () => {
    try {
      for await (const keys of cache.client.scanIterator({
        MATCH: `shop-backend:cache:${prefix}*`,
        COUNT: 100,
      })) {
        if (keys.length) await cache.client.unlink(keys);
      }
    } finally {
      await cache.onModuleDestroy();
    }
  });

  async function pageKeys(namespace) {
    const version = await cache.client.get(cache.versionKey(namespace));
    const keys = [];
    for await (const batch of cache.client.scanIterator({
      MATCH: `shop-backend:cache:${namespace}:${version}:*`,
    })) keys.push(...batch);
    return keys;
  }

  await t.test('repeated reads skip the loader and pages have a TTL', async () => {
    const namespace = `${prefix}:hits`;
    let reads = 0;
    const load = async () => ({ reads: ++reads });
    assert.deepEqual(await cache.remember(namespace, { page: 1 }, load), { reads: 1 });
    assert.deepEqual(await cache.remember(namespace, { page: 1 }, load), { reads: 1 });
    assert.equal(reads, 1);
    const [key] = await pageKeys(namespace);
    const ttl = await cache.client.ttl(key);
    assert.ok(ttl > 0 && ttl <= cache.ttl);

    await cache.client.pExpire(key, 50);
    await delay(100);
    assert.deepEqual(await cache.remember(namespace, { page: 1 }, load), { reads: 2 });
  });

  await t.test('invalidation refreshes every page and filter', async () => {
    const namespace = `${prefix}:invalidate`;
    let value = 'before';
    const load = async () => value;
    const queries = [{ page: 1 }, { page: 2 }, { search: 'phone' }];
    for (const query of queries) await cache.remember(namespace, query, load);
    value = 'after';
    await cache.invalidate(namespace);
    for (const query of queries) {
      assert.equal(await cache.remember(namespace, query, load), 'after');
    }
  });

  await t.test('an in-flight old query cannot repopulate the active cache', async () => {
    const namespace = `${prefix}:race`;
    let release;
    let started;
    const loading = new Promise((resolve) => { started = resolve; });
    const pending = cache.remember(namespace, {}, async () => {
      started();
      return new Promise((resolve) => { release = resolve; });
    });
    await loading;
    await cache.invalidate(namespace);
    release('old');
    await pending;
    assert.equal(await cache.remember(namespace, {}, async () => 'fresh'), 'fresh');
  });

  await t.test('eviction of the version never revives an older page', async () => {
    const namespace = `${prefix}:eviction`;
    await cache.remember(namespace, {}, async () => 'old');
    await cache.client.del(cache.versionKey(namespace));
    assert.equal(await cache.remember(namespace, {}, async () => 'fresh'), 'fresh');
  });

  await t.test('loader errors are not cached', async () => {
    const namespace = `${prefix}:error`;
    await assert.rejects(cache.remember(namespace, {}, async () => {
      throw new Error('database failed');
    }), /database failed/);
    assert.equal(await cache.remember(namespace, {}, async () => 'recovered'), 'recovered');
  });

  await t.test('invalid JSON is replaced with a fresh value', async () => {
    const namespace = `${prefix}:json`;
    await cache.remember(namespace, {}, async () => 'original');
    const [key] = await pageKeys(namespace);
    await cache.client.set(key, '{invalid', { EX: cache.ttl });
    assert.equal(await cache.remember(namespace, {}, async () => 'fresh'), 'fresh');
  });
});
