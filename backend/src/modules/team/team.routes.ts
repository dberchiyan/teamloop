import type { OpenAPIHono } from '@hono/zod-openapi';
import {
  AddTeamMemberRequestSchema,
  CreateTeamRequestSchema,
  HTTP_STATUS,
  TeamIdParamSchema,
  TeamListResponseSchema,
  TeamMemberParamsSchema,
  type TeamResponse,
  TeamResponseSchema,
  UpdateTeamRequestSchema,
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
import type { TeamRecord } from './team.repo.js';
import type { TeamService } from './team.service.js';

export interface TeamRoutesDeps {
  readonly teamService: TeamService;
  readonly catalog: RouteCatalog;
  readonly auth: RouteAuthMiddlewares;
}

const toTeamResponse = (record: TeamRecord): TeamResponse => ({
  id: record.id,
  name: record.name,
  description: record.description,
  members: record.members.map((m) => ({
    id: m.id,
    fullName: m.fullName,
    email: m.email,
    role: m.role,
    isActive: m.isActive,
  })),
  productCount: record.productCount,
  version: record.version,
  createdAt: record.createdAt.toISOString(),
  updatedAt: record.updatedAt.toISOString(),
});

const listTeamsRoute = defineRoute({
  method: 'get',
  path: '/',
  tags: ['Teams'],
  summary: 'List workspace teams with members and product counts (bounded at 100).',
  operationId: 'listTeams',
  access: can.viewWorkspace,
  status: HTTP_STATUS.OK,
  response: TeamListResponseSchema,
});

const createTeamRoute = defineRoute({
  method: 'post',
  path: '/',
  tags: ['Teams'],
  summary: 'Create a new team and optionally assign initial members.',
  operationId: 'createTeam',
  access: can.manageTeams,
  status: HTTP_STATUS.CREATED,
  errors: ['CONFLICT', 'BUSINESS_RULE_VIOLATED'],
  request: { body: CreateTeamRequestSchema },
  response: TeamResponseSchema,
});

const getTeamRoute = defineRoute({
  method: 'get',
  path: '/{teamId}',
  tags: ['Teams'],
  summary: 'Fetch details and members of a single team.',
  operationId: 'getTeam',
  access: can.viewTeam,
  status: HTTP_STATUS.OK,
  request: { params: TeamIdParamSchema },
  response: TeamResponseSchema,
});

const updateTeamRoute = defineRoute({
  method: 'patch',
  path: '/{teamId}',
  tags: ['Teams'],
  summary: 'Update team name or description.',
  operationId: 'updateTeam',
  access: can.manageTeam,
  status: HTTP_STATUS.OK,
  errors: ['CONFLICT', 'CONCURRENT_MODIFICATION'],
  request: { params: TeamIdParamSchema, body: UpdateTeamRequestSchema },
  response: TeamResponseSchema,
});

const deleteTeamRoute = defineRoute({
  method: 'delete',
  path: '/{teamId}',
  tags: ['Teams'],
  summary: 'Delete a team that has no linked products.',
  operationId: 'deleteTeam',
  access: can.manageTeam,
  status: HTTP_STATUS.NO_CONTENT,
  errors: ['BUSINESS_RULE_VIOLATED'],
  request: { params: TeamIdParamSchema },
});

const addTeamMemberRoute = defineRoute({
  method: 'post',
  path: '/{teamId}/members',
  tags: ['Teams'],
  summary: 'Add an existing workspace member to a team.',
  operationId: 'addTeamMember',
  access: can.manageTeam,
  status: HTTP_STATUS.CREATED,
  errors: ['CONFLICT', 'BUSINESS_RULE_VIOLATED'],
  request: { params: TeamIdParamSchema, body: AddTeamMemberRequestSchema },
  response: TeamResponseSchema,
});

const removeTeamMemberRoute = defineRoute({
  method: 'delete',
  path: '/{teamId}/members/{memberId}',
  tags: ['Teams'],
  summary: 'Remove a member from a team.',
  operationId: 'removeTeamMember',
  access: can.manageTeamMember,
  status: HTTP_STATUS.NO_CONTENT,
  request: { params: TeamMemberParamsSchema },
});

/** CORE-20: HTTP routes for team management and membership assignment. */
export const createTeamRoutes = (deps: TeamRoutesDeps): OpenAPIHono => {
  const router = createRouter();
  const basePath = '/api/v1/teams';

  mountRoute(router, basePath, deps.catalog, deps.auth, listTeamsRoute, async (c) => {
    const principal = getPrincipal(c);
    const items = await deps.teamService.list(principal.tenantId);
    return respond(c, TeamListResponseSchema, {
      items: items.map(toTeamResponse),
      total: items.length,
    });
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, createTeamRoute, async (c) => {
    const principal = getPrincipal(c);
    const req = CreateTeamRequestSchema.parse(await c.req.json());
    const created = await deps.teamService.create(
      principal.tenantId,
      { name: req.name, description: req.description, memberIds: req.memberIds },
      toActor(principal),
    );
    return respond(c, TeamResponseSchema, toTeamResponse(created), HTTP_STATUS.CREATED);
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, getTeamRoute, async (c) => {
    const principal = getPrincipal(c);
    const { teamId } = TeamIdParamSchema.parse(c.req.param());
    const team = await deps.teamService.getById(principal.tenantId, teamId);
    return respond(c, TeamResponseSchema, toTeamResponse(team));
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, updateTeamRoute, async (c) => {
    const principal = getPrincipal(c);
    const { teamId } = TeamIdParamSchema.parse(c.req.param());
    const req = UpdateTeamRequestSchema.parse(await c.req.json());
    const updated = await deps.teamService.update(
      principal.tenantId,
      teamId,
      {
        ...(req.name !== undefined ? { name: req.name } : {}),
        ...(req.description !== undefined ? { description: req.description } : {}),
        version: req.version,
      },
      toActor(principal),
    );
    return respond(c, TeamResponseSchema, toTeamResponse(updated));
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, deleteTeamRoute, async (c) => {
    const principal = getPrincipal(c);
    const { teamId } = TeamIdParamSchema.parse(c.req.param());
    await deps.teamService.remove(principal.tenantId, teamId, toActor(principal));
    return c.body(null, HTTP_STATUS.NO_CONTENT);
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, addTeamMemberRoute, async (c) => {
    const principal = getPrincipal(c);
    const { teamId } = TeamIdParamSchema.parse(c.req.param());
    const req = AddTeamMemberRequestSchema.parse(await c.req.json());
    const updated = await deps.teamService.addMember(principal.tenantId, teamId, req.memberId, toActor(principal));
    return respond(c, TeamResponseSchema, toTeamResponse(updated), HTTP_STATUS.CREATED);
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, removeTeamMemberRoute, async (c) => {
    const principal = getPrincipal(c);
    const { teamId, memberId } = TeamMemberParamsSchema.parse(c.req.param());
    await deps.teamService.removeMember(principal.tenantId, teamId, memberId, toActor(principal));
    return c.body(null, HTTP_STATUS.NO_CONTENT);
  });

  return router;
};
