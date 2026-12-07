import { ResourceNotFoundException } from '../exception/api-exception.js';
import type { PermissionService } from './permission.service.js';
import type { Principal } from './principal.js';

export type PolicyScope = 'tenant' | 'account' | 'platform';

export interface Policy<P extends string = string> {
  readonly params: readonly P[];
  readonly check: (
    principal: Principal,
    args: Record<P, string>,
    perms: PermissionService,
  ) => Promise<boolean> | boolean;
  readonly scope: PolicyScope;
}

/** SEC-1: Declare a typed route authorisation policy. */
export const policy = <P extends string>(
  params: readonly P[],
  check: (principal: Principal, args: Record<P, string>, perms: PermissionService) => Promise<boolean> | boolean,
  scope: PolicyScope = 'tenant',
): Policy<P> => ({ params, check, scope });

/** Allow any authenticated principal within the declared scope. */
export const everyone = (): boolean => true;

/** SEC-5: Convert a missing foreign-tenant resource check into 404 instead of 403. */
export const orNotFound = (exists: boolean): boolean => {
  if (!exists) {
    throw new ResourceNotFoundException();
  }
  return true;
};
