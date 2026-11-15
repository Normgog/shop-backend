import { createParamDecorator } from '@nestjs/common';

/**
 * Returns the JWT payload that `JwtAuthGuard` put on the request.
 * Usage: `findAll(@CurrentUser() user)`.
 */
export const CurrentUser = createParamDecorator(
  (data, context) => context.switchToHttp().getRequest().user,
);
