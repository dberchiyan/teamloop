import type { MiddlewareHandler } from 'hono';

import type { AuthService } from '../../modules/auth/auth.service.js';
import { ForbiddenException, SessionExpiredException, UnauthorizedException } from '../exception/api-exception.js';
import { getOptionalPrincipal, type Principal, setPrincipal } from './principal.js';
import type { SessionCookies } from './session-cookies.js';
import { sha256Hex, timingSafeHashEqual } from './token-hash.js';

const CSRF_HEADER = 'x-xsrf-token';

/** AUTH-1 & AUTH-2: Resolve HttpOnly session cookie into Principal; clear invalid/expired cookies. */
export const createSessionMiddleware = (authService: AuthService, cookies: SessionCookies): MiddlewareHandler => {
  return async (c, next) => {
    const rawToken = cookies.readSessionToken(c);
    if (!rawToken) {
      throw new UnauthorizedException();
    }

    const resolved = await authService.resolveSession(rawToken);
    if (resolved.status === 'expired') {
      cookies.clear(c);
      throw new SessionExpiredException();
    }
    if (resolved.status !== 'valid' || !resolved.session) {
      cookies.clear(c);
      throw new UnauthorizedException();
    }

    const { session } = resolved;
    const authorities = [session.role];
    const principal: Principal = {
      userId: session.userId,
      tenantId: session.tenantId,
      tenantName: session.tenantName,
      email: session.email,
      fullName: session.fullName,
      role: session.role,
      sessionId: session.sessionId,
      csrfTokenHash: session.csrfTokenHash,
      authorities,
      hasAuthority: (authority) => authorities.includes(authority),
    };
    setPrincipal(c, principal);
    await next();
  };
};

/** AUTH-5: Verify double-submit CSRF cookie and header against the persisted session hash. */
export const createCsrfMiddleware = (cookies: SessionCookies): MiddlewareHandler => {
  return async (c, next) => {
    const principal = getOptionalPrincipal(c);
    if (!principal) {
      throw new UnauthorizedException();
    }
    const headerToken = c.req.header(CSRF_HEADER);
    const cookieToken = cookies.readCsrfCookie(c);
    if (!headerToken || !cookieToken) {
      throw new ForbiddenException('errors.auth.csrfInvalid');
    }

    const headerHash = sha256Hex(headerToken);
    const cookieHash = sha256Hex(cookieToken);
    const isValid =
      timingSafeHashEqual(headerHash, principal.csrfTokenHash) &&
      timingSafeHashEqual(cookieHash, principal.csrfTokenHash);

    if (!isValid) {
      throw new ForbiddenException('errors.auth.csrfInvalid');
    }
    await next();
  };
};
