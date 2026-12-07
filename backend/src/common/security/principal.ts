import type { UserRole } from '@teamloop/contracts';
import type { Context } from 'hono';

import { UnauthorizedException } from '../exception/api-exception.js';
import type { Actor } from './actor.js';

/** Authenticated HTTP session principal available in route handlers and policies only. */
export interface Principal {
  readonly userId: string;
  readonly tenantId: string;
  readonly tenantName: string;
  readonly email: string;
  readonly fullName: string;
  readonly role: UserRole;
  readonly sessionId: string;
  readonly csrfTokenHash: string;
  readonly authorities: readonly UserRole[];
  hasAuthority(authority: UserRole): boolean;
}

const PRINCIPAL_KEY = 'teamloop.principal';

export const setPrincipal = (c: Context, principal: Principal): void => {
  c.set(PRINCIPAL_KEY, principal);
};

export const getOptionalPrincipal = (c: Context): Principal | undefined =>
  c.get(PRINCIPAL_KEY) as Principal | undefined;

export const getPrincipal = (c: Context): Principal => {
  const principal = getOptionalPrincipal(c);
  if (!principal) {
    throw new UnauthorizedException();
  }
  return principal;
};

/** CORE-25: Project an HTTP Principal down to a domain Actor for service calls. */
export const toActor = (principal: Principal): Actor => ({
  userId: principal.userId,
  tenantId: principal.tenantId,
  role: principal.role,
});
