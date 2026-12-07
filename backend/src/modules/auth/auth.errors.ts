import { ConflictException, ForbiddenException, UnauthorizedException } from '../../common/exception/api-exception.js';

/** CORE-24: Auth module domain error factory. */
export const AuthError = {
  invalidCredentials: (): UnauthorizedException => new UnauthorizedException('errors.auth.invalidCredentials'),
  accountDisabled: (): ForbiddenException => new ForbiddenException('errors.auth.accountDisabled'),
  emailTaken: (): ConflictException => new ConflictException('errors.auth.emailTaken', { field: 'email' }),
} as const;
