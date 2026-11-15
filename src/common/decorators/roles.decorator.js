import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/**
 * Usage: @Roles('admin')
 */
export const Roles = (...roles) => SetMetadata(ROLES_KEY, roles);
