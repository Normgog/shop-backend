import { config as loadEnv } from 'dotenv';
import { configureCloudinary } from '../config/cloudinary.config';

loadEnv({ quiet: true });

async function main() {
  const result = await configureCloudinary().api.ping();
  if (result.status !== 'ok') throw new Error('Cloudinary did not acknowledge ping');
  console.log('Cloudinary connection: OK');
}

main().catch(() => {
  // Provider error objects may contain request configuration and credentials.
  console.error('Cloudinary connection failed. Check the local environment settings.');
  process.exitCode = 1;
});
