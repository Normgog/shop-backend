import { createHash } from 'node:crypto';

export function validateMediaManifest(manifest) {
  if (!manifest || Array.isArray(manifest) || !Object.keys(manifest).length) {
    throw new Error('The media manifest must contain products');
  }

  for (const [slug, entry] of Object.entries(manifest)) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error('Invalid product slug in media manifest');
    }
    const sources = entry?.sources;
    if (!Array.isArray(sources) || sources.length < 3) {
      throw new Error(`${slug} needs at least three source images`);
    }
    const urls = sources.map((source) => {
      let url;
      try {
        url = new URL(source.url);
      } catch {
        throw new Error(`${slug} has an invalid source URL`);
      }
      if (url.protocol !== 'https:' || url.username || url.password) {
        throw new Error(`${slug} requires public HTTPS source URLs`);
      }
      return url.href;
    });
    if (new Set(urls).size !== urls.length) {
      throw new Error(`${slug} has duplicate source images`);
    }
  }
}

export async function uploadProductMedia(manifest, client) {
  // Validate the whole manifest before creating any remote assets.
  validateMediaManifest(manifest);
  const result = {};

  for (const [slug, entry] of Object.entries(manifest)) {
    const images = [];
    for (const [index, source] of entry.sources.entries()) {
      const digest = createHash('sha256').update(source.url).digest('hex').slice(0, 24);
      let uploaded;
      try {
        uploaded = await client.uploader.upload(source.url, {
          public_id: `shop-backend/products/${slug}/${digest}`,
          resource_type: 'image',
          overwrite: false,
          timeout: 60000,
        });
      } catch (error) {
        const status = Number.isInteger(error.http_code) ? error.http_code : 'unavailable';
        const failure = new Error('Cloudinary image upload failed');
        failure.publicMessage = `Upload failed for ${slug}, image ${index + 1} (HTTP ${status})`;
        throw failure;
      }
      const url = new URL(uploaded.secure_url);
      if (url.protocol !== 'https:' || url.hostname !== 'res.cloudinary.com' ||
          url.username || url.password || !url.pathname.includes('/image/upload/')) {
        throw new Error('Cloudinary did not return a public HTTPS image URL');
      }
      images.push(url.href);
    }
    if (new Set(images).size !== images.length) {
      throw new Error(`${slug} did not receive distinct image URLs`);
    }
    result[slug] = { ...entry, images };
  }
  return result;
}
