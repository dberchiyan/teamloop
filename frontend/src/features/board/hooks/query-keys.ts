import type { TaskListQuery } from '@teamloop/contracts';

export const boardKeys = {
  all: ['board'] as const,
  product: (productId: string) => [...boardKeys.all, productId] as const,
  tasks: (productId: string, query?: TaskListQuery) => [...boardKeys.product(productId), 'tasks', query ?? {}] as const,
  timeline: (productId: string, taskId: string) =>
    [...boardKeys.product(productId), 'tasks', taskId, 'timeline'] as const,
};
