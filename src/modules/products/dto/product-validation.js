import { registerDecorator } from 'class-validator';

// PostgreSQL products.price is numeric(10, 2) and stock_quantity is integer.
export const MAX_PRODUCT_PRICE = 99_999_999.99;
export const MAX_STOCK_QUANTITY = 2_147_483_647;

export function IsCentAmount() {
  return (target, propertyName) => {
    registerDecorator({
      name: 'isCentAmount',
      target: target.constructor,
      propertyName,
      validator: {
        validate(value) {
          return Number.isFinite(value) && Number(value.toFixed(2)) === value;
        },
        defaultMessage: () => 'price must be a number with at most two decimal places',
      },
    });
  };
}
