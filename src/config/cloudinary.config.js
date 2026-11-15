import { v2 as cloudinary } from 'cloudinary';

export function configureCloudinary(env = process.env) {
  const fields = [
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
  ];
  const missing = fields.filter((field) => !env[field]?.trim());

  if (missing.length) {
    throw new Error(`Missing Cloudinary settings: ${missing.join(', ')}`);
  }

  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: env.CLOUDINARY_API_KEY.trim(),
    api_secret: env.CLOUDINARY_API_SECRET.trim(),
    secure: true,
  });
  return cloudinary;
}
