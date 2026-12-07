import { USER_ROLES, type UserRole } from '@teamloop/contracts';

/** ARCH-37: Centralised cosmetic UI access registry; API policies remain authoritative. */
export const ACCESS = {
  'products.manage': [USER_ROLES.PROJECT_MANAGER],
  'teams.manage': [USER_ROLES.PROJECT_MANAGER],
  'members.manage': [USER_ROLES.PROJECT_MANAGER],
  'tasks.create': [USER_ROLES.PROJECT_MANAGER, USER_ROLES.DEVELOPER, USER_ROLES.QA],
  'tasks.deleteAny': [USER_ROLES.PROJECT_MANAGER],
} as const satisfies Record<string, readonly UserRole[]>;

export type AccessPart = keyof typeof ACCESS;

export const roleHasAccess = (role: UserRole | undefined, part: AccessPart): boolean => {
  if (!role) {
    return false;
  }
  const allowed: readonly UserRole[] = ACCESS[part];
  return allowed.includes(role);
};
