const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
require('dotenv').config({ quiet: true });
const { Client } = require('pg');
const { buildPostgresClientOptions } = require('../dist/config/postgres.config');

const api = process.env.TEST_API_URL || 'http://localhost:3000';

async function request(method, path, { body, token } = {}) {
  const response = await fetch(`${api}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, data: await response.json() };
}

test('validation and concurrent writes through the HTTP API', async (t) => {
  const marker = `write-test-${randomUUID()}`;
  const account = { email: `${marker}@example.com`, password: 'WriteTest12345' };
  const cartAccount = { ...account, email: `${marker}-cart@example.com` };
  const db = new Client(buildPostgresClientOptions(process.env, { preferDirect: true }));
  const productIds = new Set();
  let adminToken;

  await db.connect();
  t.after(async () => {
    try {
      for (const id of productIds) {
        const response = await request('DELETE', `/products/${id}`, { token: adminToken });
        assert.equal(response.status, 200);
      }
    } finally {
      try {
        await db.query('DELETE FROM users WHERE email = ANY($1::text[])', [
          [account.email, cartAccount.email],
        ]);
      } finally {
        await db.end();
      }
    }
  });

  await t.test('duplicate concurrent registrations produce one success and three conflicts', async () => {
    const responses = await Promise.all(Array.from({ length: 4 }, () =>
      request('POST', '/auth/register', { body: account })));
    assert.deepEqual(responses.map(({ status }) => status).sort(), [201, 409, 409, 409]);
    const saved = await db.query('SELECT count(*)::int AS count FROM users WHERE email = $1', [account.email]);
    assert.equal(saved.rows[0].count, 1);
  });

  const admin = await request('POST', '/auth/login', {
    body: {
      email: process.env.ADMIN_EMAIL || 'admin@example.com',
      password: process.env.ADMIN_PASSWORD || 'admin12345',
    },
  });
  assert.equal(admin.status, 200);
  adminToken = admin.data.access_token;

  const fixture = {
    title: marker,
    description: 'Temporary write test',
    price: 10,
    images: [1, 2, 3].map((n) => `https://example.com/${n}.jpg`),
  };
  async function createProduct(body) {
    const result = await request('POST', '/products', { token: adminToken, body });
    if (result.status === 201) productIds.add(result.data.id);
    return result;
  }

  const created = await createProduct(fixture);
  assert.equal(created.status, 201);
  const productPath = `/products/${created.data.id}`;
  const updateProduct = (body) => request('PATCH', productPath, { token: adminToken, body });

  await t.test('product writes reject null and numbers outside the database limits', async () => {
    assert.equal(created.data.rating, 0);
    assert.equal(created.data.stockQuantity, 0);
    const invalid = [
      ...['title', 'description', 'price', 'rating', 'images', 'stockQuantity']
        .map((field) => [field, null]),
      ['price', 100_000_000],
      ['price', 1e-8],
      ['stockQuantity', 2_147_483_648],
    ];
    for (const [field, value] of invalid) {
      const body = { [field]: value };
      assert.equal((await createProduct({ ...fixture, ...body })).status, 400, `POST ${field}: ${value}`);
      assert.equal((await updateProduct(body)).status, 400, `PATCH ${field}: ${value}`);
    }

    const limits = { price: 99_999_999.99, stockQuantity: 2_147_483_647 };
    const updated = await updateProduct(limits);
    assert.equal(updated.status, 200);
    assert.equal(updated.data.price, limits.price);
    assert.equal(updated.data.stockQuantity, limits.stockQuantity);
    assert.equal(updated.data.title, fixture.title);
  });

  await t.test('concurrent additions preserve the total and enforce stock', async () => {
    assert.equal((await updateProduct({ price: 10, stockQuantity: 15 })).status, 200);
    const registered = await request('POST', '/auth/register', { body: cartAccount });
    assert.equal(registered.status, 201);
    const token = registered.data.access_token;
    const addMany = async (count) => {
      const responses = await Promise.all(Array.from({ length: count }, () =>
        request('POST', '/cart/items', { token, body: { productId: created.data.id, quantity: 1 } })));
      return responses.map(({ status }) => status).sort();
    };
    const getCart = async () => {
      const result = await request('GET', '/cart', { token });
      assert.equal(result.status, 200);
      return result.data;
    };

    assert.deepEqual(await addMany(8), Array(8).fill(201));
    assert.equal((await getCart()).total_quantity, 8);
    assert.deepEqual(await addMany(6), Array(6).fill(201));
    assert.equal((await getCart()).total_quantity, 14);
    assert.deepEqual(await addMany(2), [201, 400]);
    const cart = await getCart();
    assert.equal(cart.items.length, 1);
    assert.equal(cart.items[0].quantity, 15);

    const itemPath = `/cart/items/${cart.items[0].id}`;
    const update = await request('PATCH', itemPath, { token, body: { quantity: 2 } });
    assert.equal(update.status, 200);
    assert.equal(update.data.total_quantity, 2);
    const removal = await request('DELETE', itemPath, { token });
    assert.equal(removal.status, 200);
    assert.deepEqual(removal.data.items, []);
  });
});
