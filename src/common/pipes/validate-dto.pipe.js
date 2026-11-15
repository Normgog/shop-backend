import { ValidationPipe } from '@nestjs/common';

/**
 * Babel does not emit `design:paramtypes`, so NestJS cannot guess a DTO
 * class from `@Body()`. This helper passes the class explicitly.
 */
export function validateDto(dtoClass) {
  return new ValidationPipe({
    expectedType: dtoClass,
    whitelist: true,
    transform: true,
  });
}
