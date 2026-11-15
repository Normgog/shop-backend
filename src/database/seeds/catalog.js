import catalog from './product-catalog.json';
import media from './product-media.json';

export function getSeedProducts() {
  return catalog.map(({ slug, ...product }) => {
    const images = media[slug]?.images;
    if (!Array.isArray(images) || images.length < 3 || new Set(images).size !== images.length) {
      throw new Error(`Published Cloudinary images are missing for ${slug}`);
    }
    for (const image of images) {
      const url = new URL(image);
      if (url.protocol !== 'https:' || url.hostname !== 'res.cloudinary.com' ||
          !url.pathname.includes('/image/upload/') || url.username || url.password) {
        throw new Error(`Invalid Cloudinary image for ${slug}`);
      }
    }
    return { ...product, images };
  });
}
