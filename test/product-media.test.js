const assert = require('node:assert/strict');
const { test } = require('node:test');
const { uploadProductMedia } = require('../dist/media/product-media');
const { getSeedProducts } = require('../dist/database/seeds/catalog');

test('published catalog contains the six frontend products with three distinct images', () => {
  const products = getSeedProducts();
  assert.deepEqual(products.map((product) => product.title), [
    'Premium Wireless Headphones', 'Portable Bluetooth Speaker',
    'Professional DSLR Camera', 'Professional Laptop Pro',
    'Smart Fitness Watch Ultra', 'Ultra-Thin Tablet Pro',
  ]);
  for (const product of products) {
    assert.equal(product.images.length, 3);
    assert.equal(new Set(product.images).size, 3);
    assert.ok(product.images.every((url) => url.startsWith('https://res.cloudinary.com/')));
  }
});

function manifest() {
  return {
    'demo-product': {
      sources: [1, 2, 3].map((n) => ({ url: `https://example.com/${n}.jpg` })),
      images: ['previous manifest value'],
    },
  };
}

test('a bad later product prevents all billable uploads', async () => {
  let uploads = 0;
  const client = { uploader: { upload: async () => { uploads++; } } };
  const input = { ...manifest(), 'bad-product': { sources: [] } };
  await assert.rejects(uploadProductMedia(input, client), /three source images/);
  assert.equal(uploads, 0);
});

test('duplicates and credentials in source URLs are rejected before upload', async () => {
  const client = { uploader: { upload: async () => assert.fail('must not upload') } };
  const duplicate = manifest();
  duplicate['demo-product'].sources[1] = duplicate['demo-product'].sources[0];
  await assert.rejects(uploadProductMedia(duplicate, client), /duplicate/);
  const privateUrl = manifest();
  privateUrl['demo-product'].sources[1].url = 'https://user:password@example.com/private.jpg';
  await assert.rejects(uploadProductMedia(privateUrl, client), /public HTTPS/);
});

test('repeat uploads reuse public IDs without overwriting existing assets', async () => {
  const options = [];
  const client = { uploader: { upload: async (source, config) => {
    options.push(config);
    return { secure_url: `https://res.cloudinary.com/test/image/upload/v1/${config.public_id}.jpg` };
  } } };
  const input = manifest();
  const published = await uploadProductMedia(input, client);
  assert.deepEqual(await uploadProductMedia(input, client), published);
  assert.deepEqual(options.slice(0, 3), options.slice(3));
  assert.equal(new Set(options.slice(0, 3).map((item) => item.public_id)).size, 3);
  assert.ok(options.every((item) => item.overwrite === false));
  assert.deepEqual(input['demo-product'].images, ['previous manifest value']);
  assert.equal(published['demo-product'].images.length, 3);
});

test('provider failure preserves the input and hides provider error details', async () => {
  const input = manifest();
  const original = structuredClone(input);
  let calls = 0;
  const client = { uploader: { upload: async () => {
    if (++calls === 2) throw { http_code: 401, message: 'secret-provider-details' };
    return { secure_url: 'https://res.cloudinary.com/test/image/upload/v1/first.jpg' };
  } } };
  await assert.rejects(uploadProductMedia(input, client), (error) => {
    assert.match(error.publicMessage, /image 2 \(HTTP 401\)/);
    assert.ok(!error.publicMessage.includes('secret-provider-details'));
    return true;
  });
  assert.deepEqual(input, original);
});

test('only public Cloudinary image URLs can enter the published manifest', async () => {
  const client = { uploader: { upload: async () => ({ secure_url: 'http://example.com/not-cloudinary.jpg' }) } };
  await assert.rejects(uploadProductMedia(manifest(), client), /public HTTPS image URL/);
});
