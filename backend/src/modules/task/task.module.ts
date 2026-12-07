import type { OpenAPIHono } from '@hono/zod-openapi';
import type { Logger } from 'pino';

import type { TxHost } from '../../common/db/tx-host.js';
import type { RouteAuthMiddlewares, RouteCatalog } from '../../common/http/router.js';
import { TaskRepo } from './task.repo.js';
import { createTaskRoutes } from './task.routes.js';
import { TaskService } from './task.service.js';

export interface TaskModuleDeps {
  readonly txHost: TxHost;
  readonly logger: Logger;
}

export interface TaskModule {
  readonly service: TaskService;
  readonly mountRoutes: (catalog: RouteCatalog, auth: RouteAuthMiddlewares) => OpenAPIHono;
}

/** CORE-16: Explicit constructor DI factory for the task module. */
export const createTaskModule = (deps: TaskModuleDeps): TaskModule => {
  const repo = new TaskRepo(deps.txHost);
  const service = new TaskService(repo, deps.txHost, deps.logger);
  return {
    service,
    mountRoutes: (catalog, auth) => createTaskRoutes({ taskService: service, catalog, auth }),
  };
};
