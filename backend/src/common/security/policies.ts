import { USER_ROLES } from '@teamloop/contracts';

import { everyone, orNotFound, policy } from './policy.js';

/** SEC-1..5: Declarative deny-by-default authorisation policies for all Teamloop endpoints. */
export const can = {
  /** Any authenticated user accessing their own account/session endpoints. */
  viewSelf: policy([], everyone, 'account'),

  /** Any active workspace member viewing tenant-scoped directory/overview data. */
  viewWorkspace: policy([], everyone),

  /** Project managers creating workspace members. */
  manageMembers: policy([], (principal) => principal.hasAuthority(USER_ROLES.PROJECT_MANAGER)),

  /** Project managers modifying/removing an existing member in their tenant (404 on foreign tenant). */
  manageMember: policy(['memberId'], async (principal, args, perms) => {
    if (!principal.hasAuthority(USER_ROLES.PROJECT_MANAGER)) {
      return false;
    }
    return orNotFound(await perms.isTenantMember(principal.tenantId, args.memberId));
  }),

  /** Project managers creating teams. */
  manageTeams: policy([], (principal) => principal.hasAuthority(USER_ROLES.PROJECT_MANAGER)),

  /** Any tenant member viewing a team belonging to their tenant. */
  viewTeam: policy(['teamId'], async (principal, args, perms) =>
    orNotFound(await perms.isTenantTeam(principal.tenantId, args.teamId)),
  ),

  /** Project managers updating/deleting a team or adding members to it. */
  manageTeam: policy(['teamId'], async (principal, args, perms) => {
    if (!principal.hasAuthority(USER_ROLES.PROJECT_MANAGER)) {
      return false;
    }
    return orNotFound(await perms.isTenantTeam(principal.tenantId, args.teamId));
  }),

  /** Project managers removing a member from a team within their tenant. */
  manageTeamMember: policy(['teamId', 'memberId'], async (principal, args, perms) => {
    if (!principal.hasAuthority(USER_ROLES.PROJECT_MANAGER)) {
      return false;
    }
    const teamExists = orNotFound(await perms.isTenantTeam(principal.tenantId, args.teamId));
    const memberExists = orNotFound(await perms.isTenantMember(principal.tenantId, args.memberId));
    return teamExists && memberExists;
  }),

  /** Project managers creating products. */
  manageProducts: policy([], (principal) => principal.hasAuthority(USER_ROLES.PROJECT_MANAGER)),

  /** Project managers or members of the product's team viewing a product. */
  viewProduct: policy(['productId'], async (principal, args, perms) => {
    orNotFound(await perms.isTenantProduct(principal.tenantId, args.productId));
    if (principal.hasAuthority(USER_ROLES.PROJECT_MANAGER)) {
      return true;
    }
    return perms.isUserOnProductTeam(principal.tenantId, args.productId, principal.userId);
  }),

  /** Project managers updating or deleting a product in their tenant. */
  manageProduct: policy(['productId'], async (principal, args, perms) => {
    if (!principal.hasAuthority(USER_ROLES.PROJECT_MANAGER)) {
      return false;
    }
    return orNotFound(await perms.isTenantProduct(principal.tenantId, args.productId));
  }),

  /** Any member of a product's team (or project manager) viewing the board and creating tasks. */
  accessProductBoard: policy(['productId'], async (principal, args, perms) => {
    orNotFound(await perms.isTenantProduct(principal.tenantId, args.productId));
    if (principal.hasAuthority(USER_ROLES.PROJECT_MANAGER)) {
      return true;
    }
    return perms.isUserOnProductTeam(principal.tenantId, args.productId, principal.userId);
  }),

  /** Any member of a product's team (or project manager) viewing or updating a task on the board. */
  accessProductTask: policy(['productId', 'taskId'], async (principal, args, perms) => {
    orNotFound(await perms.isTenantProductTask(principal.tenantId, args.productId, args.taskId));
    if (principal.hasAuthority(USER_ROLES.PROJECT_MANAGER)) {
      return true;
    }
    return perms.isUserOnProductTeam(principal.tenantId, args.productId, principal.userId);
  }),

  /** Project manager or task creator deleting a task on a product board. */
  deleteProductTask: policy(['productId', 'taskId'], async (principal, args, perms) => {
    orNotFound(await perms.isTenantProductTask(principal.tenantId, args.productId, args.taskId));
    if (principal.hasAuthority(USER_ROLES.PROJECT_MANAGER)) {
      return true;
    }
    return perms.isOwnTask(principal.tenantId, args.productId, args.taskId, principal.userId);
  }),

  /** Project manager or comment author deleting a task comment (404 on foreign tenant/task). */
  deleteTaskComment: policy(['productId', 'taskId', 'commentId'], async (principal, args, perms) => {
    orNotFound(await perms.isTenantTaskComment(principal.tenantId, args.productId, args.taskId, args.commentId));
    if (principal.hasAuthority(USER_ROLES.PROJECT_MANAGER)) {
      return true;
    }
    const isOnTeam = await perms.isUserOnProductTeam(principal.tenantId, args.productId, principal.userId);
    if (!isOnTeam) {
      return false;
    }
    return perms.isOwnTaskComment(principal.tenantId, args.productId, args.taskId, args.commentId, principal.userId);
  }),

  /** Any product team member (or project manager) updating or deleting a checklist item (404 on foreign tenant/task). */
  accessTaskChecklistItem: policy(['productId', 'taskId', 'itemId'], async (principal, args, perms) => {
    orNotFound(await perms.isTenantTaskChecklistItem(principal.tenantId, args.productId, args.taskId, args.itemId));
    if (principal.hasAuthority(USER_ROLES.PROJECT_MANAGER)) {
      return true;
    }
    return perms.isUserOnProductTeam(principal.tenantId, args.productId, principal.userId);
  }),
} as const;
