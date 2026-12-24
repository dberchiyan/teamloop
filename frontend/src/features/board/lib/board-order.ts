import type { TaskResponse, TaskStatus } from '@teamloop/contracts';

/** Sort tasks within a column using the same deterministic ordering as the backend. */
export const sortColumnTasks = (tasks: readonly TaskResponse[]): TaskResponse[] =>
  [...tasks].sort((a, b) => a.position - b.position || a.createdAt.localeCompare(b.createdAt));

/**
 * Translate a visual drop slot (`0..visibleTasks.length`) inside a column into the exact
 * 0-based `position` expected by the backend's `reorderColumnIds`, returning `null` if no-op.
 */
export const resolveDropTargetIndex = (input: {
  readonly allColumnTasks: readonly TaskResponse[];
  readonly visibleColumnTasks: readonly TaskResponse[];
  readonly movingTask: TaskResponse;
  readonly targetStatus: TaskStatus;
  readonly visibleGapIndex: number;
}): number | null => {
  const { allColumnTasks, visibleColumnTasks, movingTask, targetStatus, visibleGapIndex } = input;
  const clampedGap = Math.max(0, Math.min(visibleGapIndex, visibleColumnTasks.length));
  const orderedAll = sortColumnTasks(allColumnTasks);

  let rawInsertIndex: number;
  if (clampedGap >= visibleColumnTasks.length) {
    rawInsertIndex = orderedAll.length;
  } else {
    const anchor = visibleColumnTasks[clampedGap];
    const anchorIndex = anchor ? orderedAll.findIndex((item) => item.id === anchor.id) : -1;
    rawInsertIndex = anchorIndex >= 0 ? anchorIndex : orderedAll.length;
  }

  const sameColumn = movingTask.status === targetStatus;
  if (!sameColumn) {
    return Math.max(0, Math.min(rawInsertIndex, orderedAll.length));
  }

  const fromIndex = orderedAll.findIndex((item) => item.id === movingTask.id);
  if (fromIndex < 0) {
    return null;
  }

  const adjustedIndex = fromIndex < rawInsertIndex ? rawInsertIndex - 1 : rawInsertIndex;
  const clampedTarget = Math.max(0, Math.min(adjustedIndex, Math.max(0, orderedAll.length - 1)));
  return clampedTarget === fromIndex ? null : clampedTarget;
};

/**
 * Optimistically move or reorder a task in the cached board list, keeping sequential
 * 0-based positions across both source and destination columns so layout animations stay exact.
 */
export const applyOptimisticTaskMove = (
  items: readonly TaskResponse[],
  taskId: string,
  targetStatus: TaskStatus,
  targetPosition: number,
  patch: Partial<TaskResponse> = {},
): TaskResponse[] => {
  const current = items.find((item) => item.id === taskId);
  if (!current) {
    return [...items];
  }

  const moved: TaskResponse = { ...current, ...patch, status: targetStatus };
  const sourceStatus = current.status;
  const sameColumn = sourceStatus === targetStatus;

  const destWithout = sortColumnTasks(items.filter((item) => item.status === targetStatus && item.id !== taskId));
  const clamped = Math.max(0, Math.min(targetPosition, destWithout.length));
  const nextDest = [...destWithout.slice(0, clamped), moved, ...destWithout.slice(clamped)];
  const destPositionById = new Map(nextDest.map((item, idx) => [item.id, idx]));

  const sourcePositionById = sameColumn
    ? new Map<string, number>()
    : new Map(
        sortColumnTasks(items.filter((item) => item.status === sourceStatus && item.id !== taskId)).map((item, idx) => [
          item.id,
          idx,
        ]),
      );

  return items.map((item) => {
    if (item.id === taskId) {
      return { ...moved, position: destPositionById.get(taskId) ?? clamped };
    }
    const nextDestPos = destPositionById.get(item.id);
    if (nextDestPos !== undefined && nextDestPos !== item.position) {
      return { ...item, position: nextDestPos };
    }
    const nextSourcePos = sourcePositionById.get(item.id);
    if (nextSourcePos !== undefined && nextSourcePos !== item.position) {
      return { ...item, position: nextSourcePos };
    }
    return item;
  });
};
