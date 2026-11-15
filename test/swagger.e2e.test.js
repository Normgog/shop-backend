const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
require('dotenv').config({ quiet: true });
const { Client } = require('pg');
const { buildPostgresClientOptions } = require('../dist/config/postgres.config');

const api = process.env.TEST_API_URL || 'http://localhost:3000';

test('Swagger documents the live API', async (t) => {
  const response = await fetch(`${api}/api/docs-json`);
  assert.equal(response.status, 200);
  const document = await response.json();
  const { default: SwaggerParser } = await import('@apidevtools/swagger-parser');
  const resolved = await SwaggerParser.validate(structuredClone(document));

  await t.test('the OpenAPI document is valid and all 14 operations are documented', () => {
    assert.match(resolved.openapi, /^3\./);
    const operations = Object.values(document.paths).flatMap((path) =>
      Object.entries(path).filter(([method]) => ['get', 'post', 'patch', 'delete'].includes(method)));
    assert.equal(operations.length, 14);
    for (const [, operation] of operations) {
      assert.ok(operation.summary);
      assert.ok(operation.tags.length);
      assert.ok(Object.keys(operation.responses).some((code) => code.startsWith('2')));
    }
    assert.deepEqual(document.servers, [{ url: '/' }]);
  });

  await t.test('the interactive UI and its local assets are served', async () => {
    const page = await fetch(`${api}/api/docs`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /swagger-ui/);
    for (const asset of ['swagger-ui.css', 'swagger-ui-bundle.js', 'swagger-ui-init.js']) {
      const resource = await fetch(`${api}/api/docs/${asset}`);
      assert.equal(resource.status, 200, asset);
    }
  });

  await t.test('JWT locks match the actual protected routes', () => {
    assert.equal(document.components.securitySchemes.jwt.scheme, 'bearer');
    const protectedRoutes = [
      ['get', '/api/auth/me'],
      ['post', '/api/products'], ['patch', '/api/products/{id}'], ['delete', '/api/products/{id}'],
      ['get', '/api/cart'], ['post', '/api/cart/items'],
      ['patch', '/api/cart/items/{id}'], ['delete', '/api/cart/items/{id}'],
      ['post', '/api/cart/apply-promo'],
    ];
    for (const [method, path] of protectedRoutes) {
      assert.deepEqual(document.paths[path][method].security, [{ jwt: [] }]);
      assert.ok(document.paths[path][method].responses['401']);
      assert.equal(document.paths[path][method].responses['401'].content['application/json'].example.statusCode, 401);
    }
    for (const path of ['/api/health', '/api/products', '/api/products/{id}']) {
      assert.ok(!document.paths[path].get.security?.length);
    }
    for (const path of ['/api/auth/register', '/api/auth/login']) {
      assert.ok(!document.paths[path].post.security?.length);
    }
  });

  await t.test('body schemas expose JS DTO fields and distinguish required and optional values', () => {
    const schemas = resolved.components.schemas;
    assert.deepEqual(schemas.RegisterDto.required.slice().sort(), ['email', 'password']);
    assert.equal(schemas.RegisterDto.properties.password.minLength, 8);
    assert.equal(schemas.RegisterDto.properties.password.writeOnly, true);
    assert.equal(schemas.CreateProductDto.properties.images.minItems, 3);
    assert.ok(schemas.CreateProductDto.required.includes('images'));
    assert.ok(!schemas.UpdateProductDto.required?.length);
    assert.equal(schemas.AddCartItemDto.properties.quantity.default, 1);
    assert.deepEqual(schemas.AddCartItemDto.required, ['productId']);
    assert.equal(schemas.ApplyPromoDto.properties.code.example, 'SAVE10');
    assert.equal(schemas.PublicUser.properties.password, undefined);
    assert.equal(schemas.PublicUser.properties.passwordHash, undefined);
    for (const [path, method] of [
      ['/api/auth/register', 'post'], ['/api/auth/login', 'post'],
      ['/api/products', 'post'], ['/api/products/{id}', 'patch'],
      ['/api/cart/items', 'post'], ['/api/cart/items/{id}', 'patch'],
      ['/api/cart/apply-promo', 'post'],
    ]) assert.ok(resolved.paths[path][method].requestBody.content['application/json'].schema.properties);
  });

  await t.test('query constraints and UUID paths are usable by API clients', () => {
    const parameters = resolved.paths['/api/products'].get.parameters;
    assert.deepEqual(parameters.map((p) => p.name).sort(), [
      'limit', 'max_price', 'min_price', 'min_rating', 'order', 'page', 'search', 'sort_by',
    ]);
    assert.equal(parameters.find((p) => p.name === 'limit').schema.maximum, 100);
    for (const path of ['/api/products/{id}', '/api/cart/items/{id}']) {
      for (const operation of Object.values(resolved.paths[path])) {
        const id = operation.parameters.find((p) => p.name === 'id');
        assert.equal(id.in, 'path');
        assert.equal(id.required, true);
        assert.equal(id.schema.format, 'uuid');
      }
    }
  });

  await t.test('documented registration, JWT and cart requests work against the real API', async (t) => {
    let userId;
    t.after(async () => {
      if (!userId) return;
      const db = new Client(buildPostgresClientOptions(process.env, { preferDirect: true }));
      try {
        await db.connect();
        await db.query('DELETE FROM users WHERE id = $1', [userId]);
      } finally {
        await db.end();
      }
    });
    const request = (path, body, token) => fetch(`${api}/api${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const body = {
      email: `swagger-test-${randomUUID()}@example.com`,
      password: 'SwaggerTest12345',
    };
    const registration = await request('/auth/register', body);
    const auth = await registration.json();
    userId = auth.user?.id;
    assert.equal(registration.status, 201);
    for (const field of resolved.components.schemas.AuthResponse.required) assert.ok(field in auth);
    assert.equal((await request('/auth/me')).status, 401);
    const me = await request('/auth/me', undefined, auth.access_token);
    assert.equal(me.status, 200);
    const claims = await me.json();
    for (const field of resolved.components.schemas.JwtClaims.required) assert.ok(field in claims);
    assert.equal(claims.sub, userId);

    const emptyCart = await (await request('/cart', undefined, auth.access_token)).json();
    assert.equal(emptyCart.id, null);
    for (const field of resolved.components.schemas.Cart.required) assert.ok(field in emptyCart);
    const catalog = await (await request('/products?limit=1')).json();
    const added = await request('/cart/items', { productId: catalog.items[0].id }, auth.access_token);
    assert.equal(added.status, 201);
    const promo = await request('/cart/apply-promo', { code: 'SAVE10' }, auth.access_token);
    assert.equal(promo.status, 200);
    const result = await promo.json();
    for (const field of resolved.components.schemas.PromoResponse.required) assert.ok(field in result);
    assert.equal(result.promo.discount_percentage, 10);
    assert.ok(result.total < result.subtotal);
  });
});
