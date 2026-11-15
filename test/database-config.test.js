const assert = require('node:assert/strict');
const { test } = require('node:test');
const { Client } = require('pg');
const net = require('node:net');
const { once } = require('node:events');
const { buildPostgresClientOptions } = require('../dist/config/postgres.config');
const { buildDatabaseOptions } = require('../dist/config/database.config');
const { buildCachePrefix } = require('../dist/config/redis.config');
const { createPostgresSocket } = require('../dist/config/postgres-socket');

const directUrl = 'postgresql://user:p%40ss%3Aword%2Fvalue@ep-demo.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require';
const pooledUrl = directUrl.replace('ep-demo.', 'ep-demo-pooler.');

test('the API uses the pooler, while migrations and seed use the direct endpoint', () => {
  const env = { DATABASE_URL: directUrl, DATABASE_URL_POOLED: pooledUrl };
  const runtime = buildDatabaseOptions(env);
  const migration = buildDatabaseOptions(env, { preferDirect: true });
  assert.equal(runtime.host, 'ep-demo-pooler.eu-central-1.aws.neon.tech');
  assert.equal(migration.host, 'ep-demo.eu-central-1.aws.neon.tech');
  assert.equal(runtime.database, migration.database);
  assert.equal(migration.password, 'p@ss:word/value');
  assert.equal(runtime.synchronize, false);
});

test('the pg driver retains certificate verification with sslmode=require', () => {
  const options = buildPostgresClientOptions({ DATABASE_URL: directUrl });
  const client = new Client(options);
  assert.equal(client.connectionParameters.ssl.rejectUnauthorized, true);
  assert.equal(options.enableChannelBinding, true);
  assert.equal(options.connectionString, undefined);
  assert.equal(buildDatabaseOptions({ DATABASE_URL: directUrl }).url, undefined);
});

test('a direct URL alone supports both runtime and migration connections', () => {
  const env = { DATABASE_URL: directUrl, POSTGRES_HOST: 'wrong-local-host' };
  const runtime = buildPostgresClientOptions(env);
  assert.equal(runtime.host, 'ep-demo.eu-central-1.aws.neon.tech');
  assert.deepEqual(runtime, buildPostgresClientOptions(env, { preferDirect: true }));
});

test('without cloud URLs the existing local PostgreSQL settings still work', () => {
  const env = {
    DATABASE_URL: '', DATABASE_URL_POOLED: '',
    POSTGRES_HOST: 'postgres', POSTGRES_PORT: '5434',
    POSTGRES_USER: 'local-user', POSTGRES_PASSWORD: 'local-password', POSTGRES_DB: 'local-db',
  };
  const options = buildPostgresClientOptions(env, { preferDirect: true });
  assert.equal(options.host, 'postgres');
  assert.equal(options.port, 5434);
  assert.equal(options.database, 'local-db');
  assert.equal(new Client(options).connectionParameters.ssl, false);
  assert.equal(options.stream, undefined);
});

test('URL connections use separate PostgreSQL sockets without changing other network clients', () => {
  const previous = net.getDefaultAutoSelectFamilyAttemptTimeout();
  const options = buildPostgresClientOptions({ DATABASE_URL: directUrl });
  const orm = buildDatabaseOptions({ DATABASE_URL: directUrl });
  assert.equal(options.stream, createPostgresSocket);
  assert.equal(orm.extra.stream, options.stream);
  const first = new Client(options);
  const second = new Client(options);
  try {
    assert.ok(first.connection.stream instanceof net.Socket);
    assert.notEqual(first.connection.stream, second.connection.stream);
    assert.equal(first.connectionParameters.ssl.rejectUnauthorized, true);
    assert.equal(net.getDefaultAutoSelectFamilyAttemptTimeout(), previous);
  } finally {
    first.connection.stream.destroy();
    second.connection.stream.destroy();
  }
});

test('the PostgreSQL socket retains native TCP data and close behavior', async () => {
  const server = net.createServer(socket => socket.end('connection-ready'));
  const socket = createPostgresSocket();
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const data = once(socket, 'data');
    const closed = once(socket, 'close');
    socket.connect(server.address().port, 'localhost');
    assert.equal((await data)[0].toString(), 'connection-ready');
    socket.end();
    await closed;
  } finally {
    socket.destroy();
    await new Promise(resolve => server.close(resolve));
  }
});

test('misconfigured URLs cannot send migrations to another database or to PgBouncer', () => {
  assert.throws(() => buildPostgresClientOptions({
    DATABASE_URL: directUrl, DATABASE_URL_POOLED: pooledUrl.replace('/neondb?', '/other-db?'),
  }), /same database/);
  assert.throws(() => buildPostgresClientOptions({
    DATABASE_URL_POOLED: pooledUrl,
  }, { preferDirect: true }), /DATABASE_URL is required/);
  assert.throws(() => buildPostgresClientOptions({
    DATABASE_URL: pooledUrl,
  }, { preferDirect: true }), /direct endpoint/);
});

test('invalid URLs fail with useful messages that do not expose credentials', () => {
  for (const url of [
    'https://user:top-secret@example.com/db',
    'postgresql://user:top-secret@example.com/',
    'postgresql://user:top-secret@example.com/db?sslmode=disable',
    'postgresql://user:bad%ZZ@example.com/db',
  ]) {
    assert.throws(() => buildPostgresClientOptions({ DATABASE_URL: url }), (error) => {
      assert.match(error.message, /DATABASE_URL/);
      assert.ok(!error.message.includes(url));
      assert.ok(!error.message.includes('top-secret'));
      return true;
    });
  }
});

test('each database has its own cache; direct and pooled connections share it', () => {
  const direct = buildCachePrefix({ DATABASE_URL: directUrl });
  assert.equal(direct, buildCachePrefix({ DATABASE_URL: directUrl, DATABASE_URL_POOLED: pooledUrl }));
  assert.notEqual(direct, buildCachePrefix({ DATABASE_URL: directUrl.replace('/neondb?', '/other-db?') }));
  const local = buildCachePrefix({ POSTGRES_HOST: 'postgres', POSTGRES_DB: 'shop_db' });
  assert.equal(local, buildCachePrefix({ POSTGRES_HOST: 'localhost', POSTGRES_PORT: '5434', POSTGRES_DB: 'shop_db' }));
  assert.notEqual(local, direct);
  assert.notEqual(local, buildCachePrefix({ POSTGRES_DB: 'shop_catalog_db' }));
  assert.ok(!direct.includes('word'));
});
