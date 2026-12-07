import type { OpenAPIHono } from '@hono/zod-openapi';
import type { Logger } from 'pino';

import type { TxHost } from '../../common/db/tx-host.js';
import type { RouteAuthMiddlewares, RouteCatalog } from '../../common/http/router.js';
import { TeamRepo } from './team.repo.js';
import { createTeamRoutes } from './team.routes.js';
import { TeamService } from './team.service.js';

export interface TeamModuleDeps {
  readonly txHost: TxHost;
  readonly logger: Logger;
}

export interface TeamModule {
  readonly service: TeamService;
  readonly mountRoutes: (catalog: RouteCatalog, auth: RouteAuthMiddlewares) => OpenAPIHono;
}

/** CORE-16: Explicit constructor DI factory for the team module. */
export const createTeamModule = (deps: TeamModuleDeps): TeamModule => {
  const repo = new TeamRepo(deps.txHost);
  const service = new TeamService(repo, deps.txHost, deps.logger);
  return {
    service,
    mountRoutes: (catalog, auth) => createTeamRoutes({ teamService: service, catalog, auth }),
  };
};
