import {
  TASK_LIMITS,
  TASK_PRIORITY_VALUES,
  TASK_TYPE_VALUES,
  TASK_TYPES,
  type TaskPriority,
  type TaskResponse,
  type TaskType,
} from '@teamloop/contracts';
import { z } from 'zod';

export type BoardViewMode = 'board' | 'list';

export const ALL_STORIES_FOCUS = 'all';
export const STANDALONE_TASKS_FOCUS = '__standalone__';

export interface BoardUrlState {
  readonly view: BoardViewMode;
  readonly q: string;
  readonly type: TaskType | 'all';
  readonly priority: TaskPriority | 'all';
  readonly assignee: string;
  readonly story: string;
}

const BoardUrlSchema = z.object({
  view: z.enum(['board', 'list']).catch('board'),
  q: z.string().max(TASK_LIMITS.SEARCH_MAX).catch(''),
  type: z.enum(['all', ...TASK_TYPE_VALUES]).catch('all'),
  priority: z.enum(['all', ...TASK_PRIORITY_VALUES]).catch('all'),
  assignee: z.string().max(TASK_LIMITS.SEARCH_MAX).catch('all'),
  story: z.string().max(TASK_LIMITS.SEARCH_MAX).catch(ALL_STORIES_FOCUS),
});

/** Pure Zod URL search-params parser for Product Board filters and view mode. */
export const parseBoardSearchParams = (params: URLSearchParams): BoardUrlState =>
  BoardUrlSchema.parse({
    view: params.get('view') ?? undefined,
    q: params.get('q') ?? undefined,
    type: params.get('type') ?? undefined,
    priority: params.get('priority') ?? undefined,
    assignee: params.get('assignee') ?? undefined,
    story: params.get('story') ?? undefined,
  });

/** Serialize non-default Board filter values back into URLSearchParams. */
export const buildBoardSearchParams = (state: BoardUrlState): URLSearchParams => {
  const next = new URLSearchParams();
  if (state.view !== 'board') {
    next.set('view', state.view);
  }
  if (state.q.length > 0) {
    next.set('q', state.q);
  }
  if (state.type !== 'all') {
    next.set('type', state.type);
  }
  if (state.priority !== 'all') {
    next.set('priority', state.priority);
  }
  if (state.assignee !== 'all') {
    next.set('assignee', state.assignee);
  }
  if (state.story !== ALL_STORIES_FOCUS) {
    next.set('story', state.story);
  }
  return next;
};

/** Filter product board tasks by active Story focus, type, priority, assignee, and search query. */
export const filterBoardTasks = (
  allTasks: readonly TaskResponse[],
  filters: Omit<BoardUrlState, 'view'>,
): TaskResponse[] => {
  const query = filters.q.trim().toLowerCase();
  return allTasks.filter((task) => {
    if (filters.story === STANDALONE_TASKS_FOCUS) {
      if (task.type !== TASK_TYPES.TASK || task.parentId !== null) {
        return false;
      }
    } else if (filters.story !== ALL_STORIES_FOCUS) {
      if (task.id !== filters.story && task.parentId !== filters.story) {
        return false;
      }
    }
    if (filters.type !== 'all' && task.type !== filters.type) {
      return false;
    }
    if (filters.priority !== 'all' && task.priority !== filters.priority) {
      return false;
    }
    if (filters.assignee === 'unassigned' && task.assignee !== null) {
      return false;
    }
    if (filters.assignee !== 'all' && filters.assignee !== 'unassigned' && task.assignee?.id !== filters.assignee) {
      return false;
    }
    if (query.length > 0) {
      return task.title.toLowerCase().includes(query) || task.key.toLowerCase().includes(query);
    }
    return true;
  });
};
