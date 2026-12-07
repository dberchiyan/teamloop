import type { OpenAPIHono } from '@hono/zod-openapi';
import {
  CreateMemberRequestSchema,
  HTTP_STATUS,
  MemberIdParamSchema,
  MemberListQuerySchema,
  MemberListResponseSchema,
  type MemberResponse,
  MemberResponseSchema,
  UpdateMemberRequestSchema,
} from '@teamloop/contracts';

import {
  createRouter,
  defineRoute,
  mountRoute,
  respond,
  type RouteAuthMiddlewares,
  type RouteCatalog,
} from '../../common/http/router.js';
import { can } from '../../common/security/policies.js';
import { getPrincipal, toActor } from '../../common/security/principal.js';
import type { MemberRecord } from './member.repo.js';
import type { MemberService } from './member.service.js';

export interface MemberRoutesDeps {
  readonly memberService: MemberService;
  readonly catalog: RouteCatalog;
  readonly auth: RouteAuthMiddlewares;
}

const toMemberResponse = (record: MemberRecord): MemberResponse => ({
  id: record.id,
  email: record.email,
  fullName: record.fullName,
  role: record.role,
  isActive: record.isActive,
  assignedTaskCount: record.assignedTaskCount,
  completedTaskCount: record.completedTaskCount,
  teamIds: [...record.teamIds],
  version: record.version,
  createdAt: record.createdAt.toISOString(),
  updatedAt: record.updatedAt.toISOString(),
});

const listMembersRoute = defineRoute({
  method: 'get',
  path: '/',
  tags: ['Members'],
  summary: 'List workspace members with pagination and optional role/search filters.',
  operationId: 'listMembers',
  access: can.viewWorkspace,
  status: HTTP_STATUS.OK,
  request: { query: MemberListQuerySchema },
  response: MemberListResponseSchema,
});

const createMemberRoute = defineRoute({
  method: 'post',
  path: '/',
  tags: ['Members'],
  summary: 'Create a workspace member with an assigned role.',
  operationId: 'createMember',
  access: can.manageMembers,
  status: HTTP_STATUS.CREATED,
  errors: ['CONFLICT'],
  request: { body: CreateMemberRequestSchema },
  response: MemberResponseSchema,
});

const updateMemberRoute = defineRoute({
  method: 'patch',
  path: '/{memberId}',
  tags: ['Members'],
  summary: 'Update a workspace member name, role, or active status.',
  operationId: 'updateMember',
  access: can.manageMember,
  status: HTTP_STATUS.OK,
  errors: ['CONCURRENT_MODIFICATION', 'BUSINESS_RULE_VIOLATED'],
  request: { params: MemberIdParamSchema, body: UpdateMemberRequestSchema },
  response: MemberResponseSchema,
});

const deleteMemberRoute = defineRoute({
  method: 'delete',
  path: '/{memberId}',
  tags: ['Members'],
  summary: 'Remove a workspace member.',
  operationId: 'deleteMember',
  access: can.manageMember,
  status: HTTP_STATUS.NO_CONTENT,
  errors: ['BUSINESS_RULE_VIOLATED'],
  request: { params: MemberIdParamSchema },
});

/** CORE-20 & API-8: HTTP routes for workspace member directory and management. */
export const createMemberRoutes = (deps: MemberRoutesDeps): OpenAPIHono => {
  const router = createRouter();
  const basePath = '/api/v1/members';

  mountRoute(router, basePath, deps.catalog, deps.auth, listMembersRoute, async (c) => {
    const principal = getPrincipal(c);
    const query = MemberListQuerySchema.parse(c.req.query());
    const result = await deps.memberService.list(principal.tenantId, {
      page: query.page,
      size: query.size,
      ...(query.role !== undefined ? { role: query.role } : {}),
      ...(query.search !== undefined ? { search: query.search } : {}),
    });
    c.header('Cache-Control', 'no-store');
    return respond(c, MemberListResponseSchema, {
      items: result.items.map(toMemberResponse),
      total: result.total,
    });
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, createMemberRoute, async (c) => {
    const principal = getPrincipal(c);
    const req = CreateMemberRequestSchema.parse(await c.req.json());
    const created = await deps.memberService.create(
      principal.tenantId,
      {
        fullName: req.fullName,
        email: req.email,
        password: req.password,
        role: req.role,
      },
      toActor(principal),
    );
    c.header('Cache-Control', 'no-store');
    return respond(c, MemberResponseSchema, toMemberResponse(created), HTTP_STATUS.CREATED);
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, updateMemberRoute, async (c) => {
    const principal = getPrincipal(c);
    const { memberId } = MemberIdParamSchema.parse(c.req.param());
    const req = UpdateMemberRequestSchema.parse(await c.req.json());
    const updated = await deps.memberService.update(
      principal.tenantId,
      memberId,
      {
        ...(req.fullName !== undefined ? { fullName: req.fullName } : {}),
        ...(req.role !== undefined ? { role: req.role } : {}),
        ...(req.isActive !== undefined ? { isActive: req.isActive } : {}),
        version: req.version,
      },
      toActor(principal),
    );
    c.header('Cache-Control', 'no-store');
    return respond(c, MemberResponseSchema, toMemberResponse(updated));
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, deleteMemberRoute, async (c) => {
    const principal = getPrincipal(c);
    const { memberId } = MemberIdParamSchema.parse(c.req.param());
    await deps.memberService.remove(principal.tenantId, memberId, toActor(principal));
    return c.body(null, HTTP_STATUS.NO_CONTENT);
  });

  return router;
};
