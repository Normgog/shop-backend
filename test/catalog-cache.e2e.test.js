const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
require('dotenv').config({ quiet: true });
const { Client } = require('pg');
const { createClient } = require('redis');
const { buildRedisOptions, readCacheTtl } = require('../dist/config/redis.config');

const api = process.env.TEST_API_URL || 'http://localhost:3000';

async function request(path, { method = 'GET', token, body, status = 200 } = {}) {
  const response = await fetch(`${api}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const result = await response.json();
  assert.equal(response.status, status, `${method} ${path}: ${JSON.stringify(result)}`);
  return result;
}

test('catalog cache through the HTTP API', async (t) => {
  const marker = `cache-test-${randomUUID()}`;
  const redis = createClient(buildRedisOptions());
  redis.on('error', () => {});
  const db = new Client({
    host: process.env.POSTGRES_HOST || 'localhost',
    port: Number(process.env.POSTGRES_PORT || 5432),
    user: process.env.POSTGRES_USER || 'shop',
    password: process.env.POSTGRES_PASSWORD || 'shop_password',
    database: process.env.POSTGRES_DB || 'shop_db',
  });
  let product;
  let customer;
  let adminToken;
  await redis.connect();
  t.after(async () => {
    try {
      if (product) await request(`/products/${product.id}`, { method: 'DELETE', token: adminToken });
      if (customer) await db.query('DELETE FROM users WHERE id = $1', [customer.user.id]);
      await redis.del(marker);
    } finally {
      await db.end();
      await redis.close();
    }
  });
  await db.connect();
  const admin = await request('/auth/login', {
    method: 'POST',
    body: {
      email: process.env.ADMIN_EMAIL || 'admin@example.com',
      password: process.env.ADMIN_PASSWORD || 'admin12345',
    },
  });
  adminToken = admin.access_token;
  customer = await request('/auth/register', {
    method: 'POST', status: 201,
    body: { email: `${marker}@example.com`, password: 'CacheTest12345' },
  });
  await redis.set(marker, 'unrelated data');
  const query = `/products?search=${marker}&sort_by=price&limit=1`;
  const otherQuery = `/products?search=${marker}&sort_by=title&order=desc&limit=5`;

  async function activeKeys() {
    const version = await redis.get('shop-backend:cache:products:version');
    const result = [];
    for await (const batch of redis.scanIterator({
      MATCH: `shop-backend:cache:products:${version}:*`,
    })) result.push(...batch);
    return result.sort();
  }

  await t.test('creation invalidates cached empty results for all queries', async () => {
    assert.equal((await request(query)).meta.total_items, 0);
    assert.equal((await request(otherQuery)).meta.total_items, 0);
    product = await request('/products', {
      method: 'POST', token: adminToken, status: 201,
      body: {
        title: marker, description: 'Temporary catalog cache test', price: 100,
        rating: 4.5, stockQuantity: 10,
        images: [1, 2, 3].map((n) => `https://example.com/${n}.jpg`),
      },
    });
    assert.equal((await request(query)).items[0].id, product.id);
    assert.equal((await request(otherQuery)).items[0].id, product.id);
  });

  await t.test('equivalent queries hit Redis without reading changed SQL data', async () => {
    const keys = await activeKeys();
    assert.equal(keys.length, 2);
    for (const key of keys) {
      const ttl = await redis.ttl(key);
      assert.ok(ttl > 0 && ttl <= readCacheTtl());
    }
    // Change only this test fixture behind the API to prove the next response
    // comes from Redis, rather than another database query with the same result.
    await db.query('UPDATE products SET price = 110 WHERE id = $1', [product.id]);
    const result = await request(`/products?limit=1&order=asc&page=1&sort_by=price&search=${marker}`);
    assert.equal(result.items[0].price, 100);
    assert.deepEqual(await activeKeys(), keys);
  });

  await t.test('validation and admin authorization still apply', async () => {
    const version = await redis.get('shop-backend:cache:products:version');
    await request('/products?min_price=20&max_price=10', { status: 400 });
    await request('/products?page=0', { status: 400 });
    await request(`/products/${product.id}`, { method: 'PATCH', body: { price: 1 }, status: 401 });
    await request(`/products/${product.id}`, {
      method: 'DELETE', token: customer.access_token, status: 403,
    });
    assert.equal(await redis.get('shop-backend:cache:products:version'), version);
  });

  await t.test('prices, rating, search and pagination use independent cache entries', async () => {
    for (const suffix of ['&min_price=200', '&max_price=50', '&min_rating=5', '&page=2']) {
      assert.equal((await request(`${query}${suffix}`)).items.length, 0);
    }
    assert.equal((await request(`${query}&min_rating=4`)).items.length, 1);
    assert.equal((await request(`/products?search=${marker}-missing`)).items.length, 0);
    assert.equal((await request(query)).items.length, 1);
  });

  await t.test('PATCH refreshes all cached pages while preserving other fields', async () => {
    await request(`/products/${product.id}`, {
      method: 'PATCH', token: adminToken, body: { price: 120 },
    });
    for (const path of [query, otherQuery]) {
      const result = await request(path);
      assert.equal(result.items[0].price, 120);
      assert.equal(result.items[0].description, product.description);
      assert.equal(result.items[0].images.length, 3);
    }
    await request('/cart/items', {
      method: 'POST', token: customer.access_token, status: 201,
      body: { productId: product.id, quantity: 2 },
    });
    const promo = await request('/cart/apply-promo', {
      method: 'POST', token: customer.access_token, body: { code: 'SAVE10' },
    });
    assert.equal(promo.subtotal, 240);
    assert.equal(promo.total, 216);
  });

  await t.test('DELETE refreshes all queries and keeps unrelated Redis data', async () => {
    await request(`/products/${product.id}`, { method: 'DELETE', token: adminToken });
    product = undefined;
    for (const path of [query, otherQuery]) {
      const result = await request(path);
      assert.equal(result.meta.total_items, 0);
      assert.deepEqual(result.items, []);
    }
    const cart = await request('/cart', { token: customer.access_token });
    assert.deepEqual(cart.items, []);
    assert.equal(await redis.get(marker), 'unrelated data');
  });
});
