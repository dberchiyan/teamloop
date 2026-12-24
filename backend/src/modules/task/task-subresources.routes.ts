import type { OpenAPIHono } from '@hono/zod-openapi';
import {
  CreateTaskChecklistItemRequestSchema,
  CreateTaskCommentRequestSchema,
  HTTP_STATUS,
  ProductTaskChecklistParamsSchema,
  ProductTaskCommentParamsSchema,
  ProductTaskParamsSchema,
  type TaskActivityResponse,
  type TaskChecklistItemResponse,
  TaskChecklistItemResponseSchema,
  type TaskChildSummary,
  type TaskCommentResponse,
  TaskCommentResponseSchema,
  TaskTimelineResponseSchema,
  UpdateTaskChecklistItemRequestSchema,
} from '@teamloop/contracts';

import { defineRoute, mountRoute, respond, type RouteAuthMiddlewares, type RouteCatalog } from '#common/http/router.js';
import { can } from '#common/security/policies.js';
import { getPrincipal, toActor } from '#common/security/principal.js';

import type { TaskChildRecord } from './task.repo.js';
import type { TaskChecklistItemRecord } from './task-checklist.repo.js';
import type { TaskChecklistService } from './task-checklist.service.js';
import type { TaskActivityRecord, TaskCommentRecord } from './task-timeline.repo.js';
import type { TaskTimelineService } from './task-timeline.service.js';

export interface TaskSubresourceRoutesDeps {
  readonly timelineService: TaskTimelineService;
  readonly checklistService: TaskChecklistService;
  readonly catalog: RouteCatalog;
  readonly auth: RouteAuthMiddlewares;
}

const toCommentResponse = (record: TaskCommentRecord): TaskCommentResponse => ({
  id: record.id,
  taskId: record.taskId,
  body: record.body,
  author: record.author ? { id: record.author.id, fullName: record.author.fullName, role: record.author.role } : null,
  createdAt: record.createdAt.toISOString(),
  updatedAt: record.updatedAt.toISOString(),
});

const toActivityResponse = (record: TaskActivityRecord): TaskActivityResponse => ({
  id: record.id,
  taskId: record.taskId,
  action: record.action,
  actor: record.actor ? { id: record.actor.id, fullName: record.actor.fullName, role: record.actor.role } : null,
  fromValue: record.fromValue,
  toValue: record.toValue,
  createdAt: record.createdAt.toISOString(),
});

const toChecklistItemResponse = (record: TaskChecklistItemRecord): TaskChecklistItemResponse => ({
  id: record.id,
  taskId: record.taskId,
  title: record.title,
  isCompleted: record.isCompleted,
  position: record.position,
  createdAt: record.createdAt.toISOString(),
  updatedAt: record.updatedAt.toISOString(),
});

const toChildSummary = (record: TaskChildRecord): TaskChildSummary => ({
  id: record.id,
  key: record.key,
  title: record.title,
  status: record.status,
  priority: record.priority,
  assignee: record.assignee
    ? { id: record.assignee.id, fullName: record.assignee.fullName, role: record.assignee.role }
    : null,
});

const getTaskTimelineRoute = defineRoute({
  method: 'get',
  path: '/{productId}/tasks/{taskId}/timeline',
  tags: ['Tasks'],
  summary: 'Fetch comments, activity history, and checklist items for a board task.',
  operationId: 'getProductTaskTimeline',
  access: can.accessProductTask,
  status: HTTP_STATUS.OK,
  request: { params: ProductTaskParamsSchema },
  response: TaskTimelineResponseSchema,
});

const createTaskCommentRoute = defineRoute({
  method: 'post',
  path: '/{productId}/tasks/{taskId}/comments',
  tags: ['Tasks'],
  summary: 'Post a comment on a board task.',
  operationId: 'createProductTaskComment',
  access: can.accessProductTask,
  status: HTTP_STATUS.CREATED,
  errors: ['BUSINESS_RULE_VIOLATED'],
  request: { params: ProductTaskParamsSchema, body: CreateTaskCommentRequestSchema },
  response: TaskCommentResponseSchema,
});

const deleteTaskCommentRoute = defineRoute({
  method: 'delete',
  path: '/{productId}/tasks/{taskId}/comments/{commentId}',
  tags: ['Tasks'],
  summary: 'Delete a comment from a board task (author or project manager).',
  operationId: 'deleteProductTaskComment',
  access: can.deleteTaskComment,
  status: HTTP_STATUS.NO_CONTENT,
  request: { params: ProductTaskCommentParamsSchema },
});

const createChecklistItemRoute = defineRoute({
  method: 'post',
  path: '/{productId}/tasks/{taskId}/checklist',
  tags: ['Tasks'],
  summary: 'Add a checklist item / subtask to a board task.',
  operationId: 'createProductTaskChecklistItem',
  access: can.accessProductTask,
  status: HTTP_STATUS.CREATED,
  errors: ['BUSINESS_RULE_VIOLATED'],
  request: { params: ProductTaskParamsSchema, body: CreateTaskChecklistItemRequestSchema },
  response: TaskChecklistItemResponseSchema,
});

const updateChecklistItemRoute = defineRoute({
  method: 'patch',
  path: '/{productId}/tasks/{taskId}/checklist/{itemId}',
  tags: ['Tasks'],
  summary: 'Toggle completion or rename a task checklist item.',
  operationId: 'updateProductTaskChecklistItem',
  access: can.accessTaskChecklistItem,
  status: HTTP_STATUS.OK,
  request: { params: ProductTaskChecklistParamsSchema, body: UpdateTaskChecklistItemRequestSchema },
  response: TaskChecklistItemResponseSchema,
});

const deleteChecklistItemRoute = defineRoute({
  method: 'delete',
  path: '/{productId}/tasks/{taskId}/checklist/{itemId}',
  tags: ['Tasks'],
  summary: 'Remove a checklist item from a board task.',
  operationId: 'deleteProductTaskChecklistItem',
  access: can.accessTaskChecklistItem,
  status: HTTP_STATUS.NO_CONTENT,
  request: { params: ProductTaskChecklistParamsSchema },
});

/** CORE-20: Mount task timeline, comment, and checklist routes onto the task router. */
export const mountTaskSubresourceRoutes = (
  router: OpenAPIHono,
  basePath: string,
  deps: TaskSubresourceRoutesDeps,
): void => {
  mountRoute(router, basePath, deps.catalog, deps.auth, getTaskTimelineRoute, async (c) => {
    const principal = getPrincipal(c);
    const { productId, taskId } = ProductTaskParamsSchema.parse(c.req.param());
    const timeline = await deps.timelineService.getTimeline(principal.tenantId, productId, taskId);
    c.header('Cache-Control', 'no-store');
    return respond(c, TaskTimelineResponseSchema, {
      comments: timeline.comments.map(toCommentResponse),
      activities: timeline.activities.map(toActivityResponse),
      checklist: timeline.checklist.map(toChecklistItemResponse),
      children: timeline.children.map(toChildSummary),
    });
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, createTaskCommentRoute, async (c) => {
    const principal = getPrincipal(c);
    const { productId, taskId } = ProductTaskParamsSchema.parse(c.req.param());
    const req = CreateTaskCommentRequestSchema.parse(await c.req.json());
    const created = await deps.timelineService.addComment(
      principal.tenantId,
      productId,
      taskId,
      req.body,
      toActor(principal),
    );
    c.header('Cache-Control', 'no-store');
    return respond(c, TaskCommentResponseSchema, toCommentResponse(created), HTTP_STATUS.CREATED);
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, deleteTaskCommentRoute, async (c) => {
    const principal = getPrincipal(c);
    const { productId, taskId, commentId } = ProductTaskCommentParamsSchema.parse(c.req.param());
    await deps.timelineService.deleteComment(principal.tenantId, productId, taskId, commentId, toActor(principal));
    return c.body(null, HTTP_STATUS.NO_CONTENT);
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, createChecklistItemRoute, async (c) => {
    const principal = getPrincipal(c);
    const { productId, taskId } = ProductTaskParamsSchema.parse(c.req.param());
    const req = CreateTaskChecklistItemRequestSchema.parse(await c.req.json());
    const created = await deps.checklistService.addItem(
      principal.tenantId,
      productId,
      taskId,
      req.title,
      toActor(principal),
    );
    return respond(c, TaskChecklistItemResponseSchema, toChecklistItemResponse(created), HTTP_STATUS.CREATED);
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, updateChecklistItemRoute, async (c) => {
    const principal = getPrincipal(c);
    const { productId, taskId, itemId } = ProductTaskChecklistParamsSchema.parse(c.req.param());
    const req = UpdateTaskChecklistItemRequestSchema.parse(await c.req.json());
    const updated = await deps.checklistService.updateItem(
      principal.tenantId,
      productId,
      taskId,
      itemId,
      {
        ...(req.title !== undefined ? { title: req.title } : {}),
        ...(req.isCompleted !== undefined ? { isCompleted: req.isCompleted } : {}),
      },
      toActor(principal),
    );
    return respond(c, TaskChecklistItemResponseSchema, toChecklistItemResponse(updated));
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, deleteChecklistItemRoute, async (c) => {
    const principal = getPrincipal(c);
    const { productId, taskId, itemId } = ProductTaskChecklistParamsSchema.parse(c.req.param());
    await deps.checklistService.deleteItem(principal.tenantId, productId, taskId, itemId, toActor(principal));
    return c.body(null, HTTP_STATUS.NO_CONTENT);
  });
};
