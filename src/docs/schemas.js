import { EXAMPLE_IMAGES, EXAMPLE_UUID } from './examples';

export const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const object = (properties, required = Object.keys(properties)) => ({ type: 'object', properties, required });
const uuid = { type: 'string', format: 'uuid', example: EXAMPLE_UUID };
const date = { type: 'string', format: 'date-time' };
const money = { type: 'number', minimum: 0, example: 299.99 };
const images = { type: 'array', minItems: 3, items: { type: 'string', format: 'uri' }, example: EXAMPLE_IMAGES };
const role = { type: 'string', enum: ['customer', 'admin'], example: 'customer' };

export const responseSchemas = {
  Health: object({ status: { type: 'string', example: 'ok' } }),
  PublicUser: object({
    id: uuid,
    email: { type: 'string', format: 'email', example: 'customer@example.com' },
    role,
    firstName: { type: 'string', nullable: true },
    lastName: { type: 'string', nullable: true },
    phone: { type: 'string', nullable: true },
    createdAt: date,
    updatedAt: date,
  }, ['id', 'email', 'role', 'createdAt', 'updatedAt']),
  AuthResponse: object({
    access_token: { type: 'string', description: 'JWT для кнопки Authorize и заголовка Authorization: Bearer <token>.' },
    user: ref('PublicUser'),
  }),
  JwtClaims: object({
    sub: uuid,
    email: { type: 'string', format: 'email' },
    role,
    iat: { type: 'integer', description: 'Время выдачи токена, Unix timestamp.' },
    exp: { type: 'integer', description: 'Время истечения токена, Unix timestamp.' },
  }),
  Product: object({
    id: uuid,
    title: { type: 'string', example: 'Premium Wireless Headphones' },
    description: { type: 'string', example: 'Беспроводные наушники с шумоподавлением.' },
    price: money,
    rating: { type: 'number', minimum: 0, maximum: 5, example: 4.5 },
    images,
    stockQuantity: { type: 'integer', minimum: 0, example: 20 },
    createdAt: date,
    updatedAt: date,
  }),
  ProductPage: object({
    items: { type: 'array', items: ref('Product') },
    meta: object({
      total_items: { type: 'integer', minimum: 0, example: 6 },
      total_pages: { type: 'integer', minimum: 0, example: 1 },
      current_page: { type: 'integer', minimum: 1, example: 1 },
      limit: { type: 'integer', minimum: 1, maximum: 100, example: 12 },
    }),
  }),
  DeletedProduct: object({ deleted: { type: 'boolean', example: true }, id: uuid }),
  CartProduct: object({
    id: uuid,
    title: { type: 'string', example: 'Premium Wireless Headphones' },
    price: money,
    images,
    stockQuantity: { type: 'integer', minimum: 0, example: 20 },
  }),
  CartItem: object({
    id: uuid,
    productId: uuid,
    quantity: { type: 'integer', minimum: 1, example: 2 },
    product: ref('CartProduct'),
    line_total: { type: 'number', minimum: 0, example: 599.98 },
  }),
  Cart: object({
    id: { ...uuid, nullable: true, description: 'null, пока в корзину не добавлен первый товар.' },
    items: { type: 'array', items: ref('CartItem') },
    total_quantity: { type: 'integer', minimum: 0, example: 2 },
    subtotal: { type: 'number', minimum: 0, example: 599.98 },
    total: { type: 'number', minimum: 0, example: 599.98 },
  }),
  PromoResponse: object({
    cart: ref('Cart'),
    promo: object({
      code: { type: 'string', example: 'SAVE10' },
      discount_percentage: { type: 'integer', minimum: 1, maximum: 100, example: 10 },
    }),
    subtotal: { type: 'number', minimum: 0, example: 599.98 },
    discount_amount: { type: 'number', minimum: 0, example: 60 },
    total: { type: 'number', minimum: 0, example: 539.98 },
  }),
  ApiError: object({
    statusCode: { type: 'integer', example: 400 },
    message: { oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] },
    error: { type: 'string', example: 'Bad Request' },
  }),
};
