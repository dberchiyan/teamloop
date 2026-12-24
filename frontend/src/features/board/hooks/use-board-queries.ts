import {
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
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

import type { ApiError } from '@/shared/api/api-error';

import { boardApi } from '../api/board-api';
import { applyOptimisticTaskMove } from '../lib/board-order';
import { boardKeys } from './query-keys';

export const useBoardTasksQuery = (
  productId: string | undefined,
  query?: TaskListQuery,
): UseQueryResult<TaskBoardResponse, ApiError> =>
  useQuery<TaskBoardResponse, ApiError>({
    queryKey: boardKeys.tasks(productId ?? '', query),
    queryFn: ({ signal }) => boardApi.list(productId ?? '', query, signal),
    enabled: Boolean(productId),
  });

export const useTaskTimelineQuery = (
  productId: string | undefined,
  taskId: string | undefined,
): UseQueryResult<TaskTimelineResponse, ApiError> =>
  useQuery<TaskTimelineResponse, ApiError>({
    queryKey: boardKeys.timeline(productId ?? '', taskId ?? ''),
    queryFn: ({ signal }) => boardApi.timeline(productId ?? '', taskId ?? '', signal),
    enabled: Boolean(productId && taskId),
  });

export const useCreateTaskMutation = (
  productId: string,
): UseMutationResult<TaskResponse, ApiError, CreateTaskRequest> => {
  const queryClient = useQueryClient();
  return useMutation<TaskResponse, ApiError, CreateTaskRequest>({
    mutationFn: (body) => boardApi.create(productId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: boardKeys.product(productId) });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void queryClient.invalidateQueries({ queryKey: ['members'] });
    },
  });
};

export interface UpdateTaskVariables {
  readonly taskId: string;
  readonly body: UpdateTaskRequest;
}

interface UpdateTaskContext {
  readonly previous: [readonly unknown[], TaskBoardResponse | undefined][];
}

/** QRY-4: Optimistically updates board column/order with automatic rollback on failure or 409 conflict. */
export const useUpdateTaskMutation = (
  productId: string,
): UseMutationResult<TaskResponse, ApiError, UpdateTaskVariables, UpdateTaskContext> => {
  const queryClient = useQueryClient();
  return useMutation<TaskResponse, ApiError, UpdateTaskVariables, UpdateTaskContext>({
    mutationFn: ({ taskId, body }) => boardApi.update(productId, taskId, body),
    onMutate: async ({ taskId, body }) => {
      await queryClient.cancelQueries({ queryKey: boardKeys.product(productId) });
      const previous = queryClient.getQueriesData<TaskBoardResponse>({
        queryKey: boardKeys.product(productId),
      });

      for (const [key, data] of previous) {
        if (!data || !('items' in data)) {
          continue;
        }
        const existing = data.items.find((item) => item.id === taskId);
        if (!existing) {
          continue;
        }
        const patch: Partial<TaskResponse> = {
          ...(body.title !== undefined ? { title: body.title } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
          ...(body.priority !== undefined ? { priority: body.priority } : {}),
          ...(body.dueOn !== undefined ? { dueOn: body.dueOn } : {}),
        };
        const isMove = body.status !== undefined || body.position !== undefined;
        const nextItems = isMove
          ? applyOptimisticTaskMove(
              data.items,
              taskId,
              body.status ?? existing.status,
              body.position ?? existing.position,
              patch,
            )
          : data.items.map((item) => (item.id === taskId ? { ...item, ...patch } : item));
        queryClient.setQueryData<TaskBoardResponse>(key, { ...data, items: nextItems });
      }

      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context) {
        for (const [key, data] of context.previous) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSettled: (_data, _error, variables) => {
      void queryClient.invalidateQueries({ queryKey: boardKeys.product(productId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.timeline(productId, variables.taskId) });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void queryClient.invalidateQueries({ queryKey: ['members'] });
    },
  });
};

export const useDeleteTaskMutation = (productId: string): UseMutationResult<null, ApiError, string> => {
  const queryClient = useQueryClient();
  return useMutation<null, ApiError, string>({
    mutationFn: async (taskId) => {
      await boardApi.remove(productId, taskId);
      return null;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: boardKeys.product(productId) });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void queryClient.invalidateQueries({ queryKey: ['members'] });
    },
  });
};

export const useAddTaskCommentMutation = (
  productId: string,
  taskId: string,
): UseMutationResult<TaskCommentResponse, ApiError, CreateTaskCommentRequest> => {
  const queryClient = useQueryClient();
  return useMutation<TaskCommentResponse, ApiError, CreateTaskCommentRequest>({
    mutationFn: (body) => boardApi.addComment(productId, taskId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: boardKeys.timeline(productId, taskId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.product(productId) });
    },
  });
};

export const useDeleteTaskCommentMutation = (
  productId: string,
  taskId: string,
): UseMutationResult<null, ApiError, string> => {
  const queryClient = useQueryClient();
  return useMutation<null, ApiError, string>({
    mutationFn: async (commentId) => {
      await boardApi.deleteComment(productId, taskId, commentId);
      return null;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: boardKeys.timeline(productId, taskId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.product(productId) });
    },
  });
};

export const useAddChecklistItemMutation = (
  productId: string,
  taskId: string,
): UseMutationResult<TaskChecklistItemResponse, ApiError, CreateTaskChecklistItemRequest> => {
  const queryClient = useQueryClient();
  return useMutation<TaskChecklistItemResponse, ApiError, CreateTaskChecklistItemRequest>({
    mutationFn: (body) => boardApi.addChecklistItem(productId, taskId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: boardKeys.timeline(productId, taskId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.product(productId) });
    },
  });
};

export interface UpdateChecklistItemVariables {
  readonly itemId: string;
  readonly body: UpdateTaskChecklistItemRequest;
}

interface UpdateChecklistContext {
  readonly previousTimeline: TaskTimelineResponse | undefined;
  readonly previousBoards: [readonly unknown[], TaskBoardResponse | undefined][];
}

export const useUpdateChecklistItemMutation = (
  productId: string,
  taskId: string,
): UseMutationResult<TaskChecklistItemResponse, ApiError, UpdateChecklistItemVariables, UpdateChecklistContext> => {
  const queryClient = useQueryClient();
  return useMutation<TaskChecklistItemResponse, ApiError, UpdateChecklistItemVariables, UpdateChecklistContext>({
    mutationFn: ({ itemId, body }) => boardApi.updateChecklistItem(productId, taskId, itemId, body),
    onMutate: async ({ itemId, body }) => {
      const timelineKey = boardKeys.timeline(productId, taskId);
      await queryClient.cancelQueries({ queryKey: timelineKey });
      await queryClient.cancelQueries({ queryKey: boardKeys.product(productId) });

      const previousTimeline = queryClient.getQueryData<TaskTimelineResponse>(timelineKey);
      const previousBoards = queryClient.getQueriesData<TaskBoardResponse>({
        queryKey: boardKeys.product(productId),
      });

      if (previousTimeline) {
        const nextChecklist = previousTimeline.checklist.map((item) =>
          item.id === itemId
            ? {
                ...item,
                ...(body.title !== undefined ? { title: body.title } : {}),
                ...(body.isCompleted !== undefined ? { isCompleted: body.isCompleted } : {}),
              }
            : item,
        );
        queryClient.setQueryData<TaskTimelineResponse>(timelineKey, {
          ...previousTimeline,
          checklist: nextChecklist,
        });

        const completedCount = nextChecklist.filter((item) => item.isCompleted).length;
        for (const [key, board] of previousBoards) {
          if (!board || !('items' in board)) {
            continue;
          }
          queryClient.setQueryData<TaskBoardResponse>(key, {
            ...board,
            items: board.items.map((task) =>
              task.id === taskId
                ? { ...task, checklistTotal: nextChecklist.length, checklistCompleted: completedCount }
                : task,
            ),
          });
        }
      }

      return { previousTimeline, previousBoards };
    },
    onError: (_error, _variables, context) => {
      if (!context) {
        return;
      }
      if (context.previousTimeline !== undefined) {
        queryClient.setQueryData(boardKeys.timeline(productId, taskId), context.previousTimeline);
      }
      for (const [key, data] of context.previousBoards) {
        queryClient.setQueryData(key, data);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: boardKeys.timeline(productId, taskId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.product(productId) });
    },
  });
};

export const useDeleteChecklistItemMutation = (
  productId: string,
  taskId: string,
): UseMutationResult<null, ApiError, string> => {
  const queryClient = useQueryClient();
  return useMutation<null, ApiError, string>({
    mutationFn: async (itemId) => {
      await boardApi.deleteChecklistItem(productId, taskId, itemId);
      return null;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: boardKeys.timeline(productId, taskId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.product(productId) });
    },
  });
};
