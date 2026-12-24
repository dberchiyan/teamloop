import type {
  CreateTaskChecklistItemRequest,
  CreateTaskCommentRequest,
  CreateTaskRequest,
  TaskBoardResponse,
  TaskChecklistItemResponse,
  TaskCommentResponse,
  TaskListQuery,
  TaskResponse,
  TaskTimelineResponse,
  UpdateTaskChecklistItemRequest,
  UpdateTaskRequest,
} from '@teamloop/contracts';

import { apiClient, unwrap } from '@/shared/api/client';

/** QRY-11: Product Kanban board task, comment, and activity timeline API endpoints. */
export const boardApi = {
  async list(productId: string, query?: TaskListQuery, signal?: AbortSignal): Promise<TaskBoardResponse> {
    const cleanQuery = query
      ? {
          ...(query.type !== undefined ? { type: query.type } : {}),
          ...(query.parentId !== undefined ? { parentId: query.parentId } : {}),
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
        type: body.type,
        ...(body.parentId !== undefined ? { parentId: body.parentId } : {}),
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
        ...(body.type !== undefined ? { type: body.type } : {}),
        ...(body.parentId !== undefined ? { parentId: body.parentId } : {}),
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

  async timeline(productId: string, taskId: string, signal?: AbortSignal): Promise<TaskTimelineResponse> {
    const res = await apiClient.GET('/api/v1/products/{productId}/tasks/{taskId}/timeline', {
      params: { path: { productId, taskId } },
      ...(signal ? { signal } : {}),
    });
    return unwrap(res);
  },

  async addComment(productId: string, taskId: string, body: CreateTaskCommentRequest): Promise<TaskCommentResponse> {
    const res = await apiClient.POST('/api/v1/products/{productId}/tasks/{taskId}/comments', {
      params: { path: { productId, taskId } },
      body: { body: body.body },
    });
    return unwrap(res);
  },

  async deleteComment(productId: string, taskId: string, commentId: string): Promise<void> {
    const res = await apiClient.DELETE('/api/v1/products/{productId}/tasks/{taskId}/comments/{commentId}', {
      params: { path: { productId, taskId, commentId } },
    });
    unwrap(res);
  },

  async addChecklistItem(
    productId: string,
    taskId: string,
    body: CreateTaskChecklistItemRequest,
  ): Promise<TaskChecklistItemResponse> {
    const res = await apiClient.POST('/api/v1/products/{productId}/tasks/{taskId}/checklist', {
      params: { path: { productId, taskId } },
      body: { title: body.title },
    });
    return unwrap(res);
  },

  async updateChecklistItem(
    productId: string,
    taskId: string,
    itemId: string,
    body: UpdateTaskChecklistItemRequest,
  ): Promise<TaskChecklistItemResponse> {
    const res = await apiClient.PATCH('/api/v1/products/{productId}/tasks/{taskId}/checklist/{itemId}', {
      params: { path: { productId, taskId, itemId } },
      body: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.isCompleted !== undefined ? { isCompleted: body.isCompleted } : {}),
      },
    });
    return unwrap(res);
  },

  async deleteChecklistItem(productId: string, taskId: string, itemId: string): Promise<void> {
    const res = await apiClient.DELETE('/api/v1/products/{productId}/tasks/{taskId}/checklist/{itemId}', {
      params: { path: { productId, taskId, itemId } },
    });
    unwrap(res);
  },
} as const;
