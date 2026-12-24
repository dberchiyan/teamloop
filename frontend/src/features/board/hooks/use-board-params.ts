import type { TaskPriority, TaskType } from '@teamloop/contracts';
import { useSearchParams } from 'react-router';

import {
  type BoardUrlState,
  type BoardViewMode,
  buildBoardSearchParams,
  parseBoardSearchParams,
} from '../lib/board-params';

export interface UseBoardParamsResult {
  readonly params: BoardUrlState;
  readonly setViewMode: (view: BoardViewMode) => void;
  readonly setSearch: (q: string) => void;
  readonly setTypeFilter: (type: TaskType | 'all') => void;
  readonly setPriorityFilter: (priority: TaskPriority | 'all') => void;
  readonly setAssigneeFilter: (assignee: string) => void;
  readonly setStoryFocus: (story: string) => void;
}

/** Zod-backed URL state hook for Product Board search, filters, Story focus, and Board/List switch. */
export const useBoardParams = (): UseBoardParamsResult => {
  const [searchParams, setSearchParams] = useSearchParams();
  const params = parseBoardSearchParams(searchParams);

  const patch = (partial: Partial<BoardUrlState>): void => {
    const next = buildBoardSearchParams({ ...params, ...partial });
    setSearchParams(next, { replace: true });
  };

  return {
    params,
    setViewMode: (view) => {
      patch({ view });
    },
    setSearch: (q) => {
      patch({ q });
    },
    setTypeFilter: (type) => {
      patch({ type });
    },
    setPriorityFilter: (priority) => {
      patch({ priority });
    },
    setAssigneeFilter: (assignee) => {
      patch({ assignee });
    },
    setStoryFocus: (story) => {
      patch({ story });
    },
  };
};
