import type { OpenAPIHono } from '@hono/zod-openapi';
import type { Logger } from 'pino';

import type { TxHost } from '#common/db/tx-host.js';
import type { RouteAuthMiddlewares, RouteCatalog } from '#common/http/router.js';

import { TaskRepo } from './task.repo.js';
import { createTaskRoutes } from './task.routes.js';
import { TaskService } from './task.service.js';
import { TaskChecklistRepo } from './task-checklist.repo.js';
import { TaskChecklistService } from './task-checklist.service.js';
import { TaskTimelineRepo } from './task-timeline.repo.js';
import { TaskTimelineService } from './task-timeline.service.js';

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
  const timelineRepo = new TaskTimelineRepo(deps.txHost);
  const checklistRepo = new TaskChecklistRepo(deps.txHost);
  const service = new TaskService(repo, timelineRepo, deps.txHost, deps.logger);
  const timelineService = new TaskTimelineService(repo, timelineRepo, checklistRepo, deps.txHost, deps.logger);
  const checklistService = new TaskChecklistService(repo, checklistRepo, deps.txHost, deps.logger);
  return {
    service,
    mountRoutes: (catalog, auth) =>
      createTaskRoutes({ taskService: service, timelineService, checklistService, catalog, auth }),
  };
};
