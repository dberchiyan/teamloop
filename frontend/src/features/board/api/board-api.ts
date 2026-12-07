import type {
  CreateTaskRequest,
  TaskBoardResponse,
  TaskListQuery,
  TaskResponse,
  UpdateTaskRequest,
} from '@teamloop/contracts';

import { apiClient, unwrap } from '@/shared/api/client';

/** QRY-11: Product Kanban board task API endpoints. */
export const boardApi = {
  async list(productId: string, query?: TaskListQuery, signal?: AbortSignal): Promise<TaskBoardResponse> {
    const cleanQuery = query
      ? {
          ...(query.status !== undefined ? { status: query.status } : {}),
          ...(query.priority !== undefined ? { priority: query.priority } : {}),
          ...(query.assigneeId !== undefined ? { assigneeId: query.assigneeId } : {}),
          ...(query.search !== undefined ? { search: query.search } : {}),
        }
      : undefined;
    const res = await apiClient.GET('/api/v1/products/{productId}/tasks', {
      params: {
        path: { productId },
        ...(cleanQuery ? { query: cleanQuery } : {}),
      },
      ...(signal ? { signal } : {}),
    });
    return unwrap(res);
  },

  async create(productId: string, body: CreateTaskRequest): Promise<TaskResponse> {
    const res = await apiClient.POST('/api/v1/products/{productId}/tasks', {
      params: { path: { productId } },
      body: {
        title: body.title,
        description: body.description,
        status: body.status,
        priority: body.priority,
        ...(body.assigneeId !== undefined ? { assigneeId: body.assigneeId } : {}),
        ...(body.dueOn !== undefined ? { dueOn: body.dueOn } : {}),
      },
    });
    return unwrap(res);
  },

  async update(productId: string, taskId: string, body: UpdateTaskRequest): Promise<TaskResponse> {
    const res = await apiClient.PATCH('/api/v1/products/{productId}/tasks/{taskId}', {
      params: { path: { productId, taskId } },
      body: {
        version: body.version,
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.priority !== undefined ? { priority: body.priority } : {}),
        ...(body.position !== undefined ? { position: body.position } : {}),
        ...(body.assigneeId !== undefined ? { assigneeId: body.assigneeId } : {}),
        ...(body.dueOn !== undefined ? { dueOn: body.dueOn } : {}),
      },
    });
    return unwrap(res);
  },

  async remove(productId: string, taskId: string): Promise<void> {
    const res = await apiClient.DELETE('/api/v1/products/{productId}/tasks/{taskId}', {
      params: { path: { productId, taskId } },
    });
    unwrap(res);
  },
} as const;
