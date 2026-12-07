import {
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import type {
  CreateTaskRequest,
  TaskBoardResponse,
  TaskListQuery,
  TaskResponse,
  UpdateTaskRequest,
} from '@teamloop/contracts';

import type { ApiError } from '@/shared/api/api-error';

import { boardApi } from '../api/board-api';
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
        if (!data) {
          continue;
        }
        const nextItems = data.items.map((item) => {
          if (item.id !== taskId) {
            return item;
          }
          return {
            ...item,
            ...(body.title !== undefined ? { title: body.title } : {}),
            ...(body.description !== undefined ? { description: body.description } : {}),
            ...(body.status !== undefined ? { status: body.status } : {}),
            ...(body.priority !== undefined ? { priority: body.priority } : {}),
            ...(body.position !== undefined ? { position: body.position } : {}),
            ...(body.dueOn !== undefined ? { dueOn: body.dueOn } : {}),
          };
        });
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
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: boardKeys.product(productId) });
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
