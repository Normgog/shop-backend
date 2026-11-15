import path from 'node:path';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { config as loadEnv } from 'dotenv';
import { configureCloudinary } from '../config/cloudinary.config';
import { uploadProductMedia } from './product-media';

loadEnv({ quiet: true });

async function main() {
  const filename = path.resolve(process.argv[2] || 'src/database/seeds/product-media.json');
  const manifest = JSON.parse(await readFile(filename, 'utf8'));
  const published = await uploadProductMedia(manifest, configureCloudinary());
  // Publish the complete manifest only after every upload has succeeded.
  const temporary = `${filename}.tmp`;
  await writeFile(temporary, `${JSON.stringify(published, null, 2)}\n`, 'utf8');
  await rename(temporary, filename);
  console.log(`Product media published: ${Object.keys(published).length} products`);
}

main().catch((error) => {
  if (error.publicMessage) console.error(error.publicMessage);
  console.error('Product media upload failed. The published manifest was not replaced.');
  process.exitCode = 1;
});
