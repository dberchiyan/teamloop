import type { OpenAPIHono } from '@hono/zod-openapi';
import {
  CreateTaskRequestSchema,
  HTTP_STATUS,
  ProductIdParamSchema,
  ProductTaskParamsSchema,
  TaskBoardResponseSchema,
  TaskListQuerySchema,
  type TaskResponse,
  TaskResponseSchema,
  UpdateTaskRequestSchema,
} from '@teamloop/contracts';

import {
  createRouter,
  defineRoute,
  mountRoute,
  respond,
  type RouteAuthMiddlewares,
  type RouteCatalog,
} from '#common/http/router.js';
import { can } from '#common/security/policies.js';
import { getPrincipal, toActor } from '#common/security/principal.js';

import type { TaskRecord } from './task.repo.js';
import type { TaskService } from './task.service.js';
import type { TaskChecklistService } from './task-checklist.service.js';
import { mountTaskSubresourceRoutes } from './task-subresources.routes.js';
import type { TaskTimelineService } from './task-timeline.service.js';

export interface TaskRoutesDeps {
  readonly taskService: TaskService;
  readonly timelineService: TaskTimelineService;
  readonly checklistService: TaskChecklistService;
  readonly catalog: RouteCatalog;
  readonly auth: RouteAuthMiddlewares;
}

const toTaskResponse = (record: TaskRecord): TaskResponse => ({
  id: record.id,
  productId: record.productId,
  productCode: record.productCode,
  productName: record.productName,
  number: record.number,
  key: record.key,
  type: record.type,
  parentId: record.parentId,
  parentKey: record.parentKey,
  parentTitle: record.parentTitle,
  title: record.title,
  description: record.description,
  status: record.status,
  priority: record.priority,
  position: record.position,
  assignee: record.assignee
    ? { id: record.assignee.id, fullName: record.assignee.fullName, role: record.assignee.role }
    : null,
  dueOn: record.dueOn,
  createdBy: record.createdBy,
  commentCount: record.commentCount,
  checklistTotal: record.checklistTotal,
  checklistCompleted: record.checklistCompleted,
  childTotal: record.childTotal,
  childDone: record.childDone,
  version: record.version,
  createdAt: record.createdAt.toISOString(),
  updatedAt: record.updatedAt.toISOString(),
});

const listTasksRoute = defineRoute({
  method: 'get',
  path: '/{productId}/tasks',
  tags: ['Tasks'],
  summary: 'List tasks on a product Kanban board with optional filters (bounded at 500).',
  operationId: 'listProductTasks',
  access: can.accessProductBoard,
  status: HTTP_STATUS.OK,
  request: { params: ProductIdParamSchema, query: TaskListQuerySchema },
  response: TaskBoardResponseSchema,
});

const createTaskRoute = defineRoute({
  method: 'post',
  path: '/{productId}/tasks',
  tags: ['Tasks'],
  summary: 'Create a task on a product board in any workflow column.',
  operationId: 'createProductTask',
  access: can.accessProductBoard,
  status: HTTP_STATUS.CREATED,
  errors: ['BUSINESS_RULE_VIOLATED'],
  request: { params: ProductIdParamSchema, body: CreateTaskRequestSchema },
  response: TaskResponseSchema,
});

const getTaskRoute = defineRoute({
  method: 'get',
  path: '/{productId}/tasks/{taskId}',
  tags: ['Tasks'],
  summary: 'Fetch details of a single board task.',
  operationId: 'getProductTask',
  access: can.accessProductTask,
  status: HTTP_STATUS.OK,
  request: { params: ProductTaskParamsSchema },
  response: TaskResponseSchema,
});

const updateTaskRoute = defineRoute({
  method: 'patch',
  path: '/{productId}/tasks/{taskId}',
  tags: ['Tasks'],
  summary: 'Update task details, column status, position, or assignee.',
  operationId: 'updateProductTask',
  access: can.accessProductTask,
  status: HTTP_STATUS.OK,
  errors: ['CONCURRENT_MODIFICATION', 'BUSINESS_RULE_VIOLATED'],
  request: { params: ProductTaskParamsSchema, body: UpdateTaskRequestSchema },
  response: TaskResponseSchema,
});

const deleteTaskRoute = defineRoute({
  method: 'delete',
  path: '/{productId}/tasks/{taskId}',
  tags: ['Tasks'],
  summary: 'Delete a task from a product board.',
  operationId: 'deleteProductTask',
  access: can.deleteProductTask,
  status: HTTP_STATUS.NO_CONTENT,
  request: { params: ProductTaskParamsSchema },
});

/** CORE-20: HTTP routes for product Kanban board tasks, comments, activity history, and checklists. */
export const createTaskRoutes = (deps: TaskRoutesDeps): OpenAPIHono => {
  const router = createRouter();
  const basePath = '/api/v1/products';

  mountRoute(router, basePath, deps.catalog, deps.auth, listTasksRoute, async (c) => {
    const principal = getPrincipal(c);
    const { productId } = ProductIdParamSchema.parse(c.req.param());
    const query = TaskListQuerySchema.parse(c.req.query());
    const items = await deps.taskService.list(principal.tenantId, productId, {
      ...(query.type !== undefined ? { type: query.type } : {}),
      ...(query.parentId !== undefined ? { parentId: query.parentId } : {}),
      ...(query.status !== undefined ? { status: query.status } : {}),
      ...(query.priority !== undefined ? { priority: query.priority } : {}),
      ...(query.assigneeId !== undefined ? { assigneeId: query.assigneeId } : {}),
      ...(query.search !== undefined && query.search.length > 0 ? { search: query.search } : {}),
    });
    return respond(c, TaskBoardResponseSchema, {
      items: items.map(toTaskResponse),
      total: items.length,
    });
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, createTaskRoute, async (c) => {
    const principal = getPrincipal(c);
    const { productId } = ProductIdParamSchema.parse(c.req.param());
    const req = CreateTaskRequestSchema.parse(await c.req.json());
    const created = await deps.taskService.create(
      principal.tenantId,
      productId,
      {
        type: req.type,
        parentId: req.parentId ?? null,
        title: req.title,
        description: req.description,
        status: req.status,
        priority: req.priority,
        assigneeId: req.assigneeId ?? null,
        dueOn: req.dueOn ?? null,
      },
      toActor(principal),
    );
    return respond(c, TaskResponseSchema, toTaskResponse(created), HTTP_STATUS.CREATED);
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, getTaskRoute, async (c) => {
    const principal = getPrincipal(c);
    const { productId, taskId } = ProductTaskParamsSchema.parse(c.req.param());
    const task = await deps.taskService.getById(principal.tenantId, productId, taskId);
    return respond(c, TaskResponseSchema, toTaskResponse(task));
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, updateTaskRoute, async (c) => {
    const principal = getPrincipal(c);
    const { productId, taskId } = ProductTaskParamsSchema.parse(c.req.param());
    const req = UpdateTaskRequestSchema.parse(await c.req.json());
    const updated = await deps.taskService.update(
      principal.tenantId,
      productId,
      taskId,
      {
        ...(req.type !== undefined ? { type: req.type } : {}),
        ...(req.parentId !== undefined ? { parentId: req.parentId } : {}),
        ...(req.title !== undefined ? { title: req.title } : {}),
        ...(req.description !== undefined ? { description: req.description } : {}),
        ...(req.status !== undefined ? { status: req.status } : {}),
        ...(req.priority !== undefined ? { priority: req.priority } : {}),
        ...(req.position !== undefined ? { position: req.position } : {}),
        ...(req.assigneeId !== undefined ? { assigneeId: req.assigneeId } : {}),
        ...(req.dueOn !== undefined ? { dueOn: req.dueOn } : {}),
        version: req.version,
      },
      toActor(principal),
    );
    return respond(c, TaskResponseSchema, toTaskResponse(updated));
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, deleteTaskRoute, async (c) => {
    const principal = getPrincipal(c);
    const { productId, taskId } = ProductTaskParamsSchema.parse(c.req.param());
    await deps.taskService.remove(principal.tenantId, productId, taskId, toActor(principal));
    return c.body(null, HTTP_STATUS.NO_CONTENT);
  });

  mountTaskSubresourceRoutes(router, basePath, {
    timelineService: deps.timelineService,
    checklistService: deps.checklistService,
    catalog: deps.catalog,
    auth: deps.auth,
  });

  return router;
};
