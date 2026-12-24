import { TASK_TYPES, type TaskStatus, type TaskType } from '@teamloop/contracts';

import { TaskError } from './task.errors.js';
import { diffPositionUpdates, reorderColumnIds } from './task.position.js';
import type { TaskRecord, TaskRepo } from './task.repo.js';
import type { TaskActivitySnapshot } from './task-activity.diff.js';

export interface ReorderPlan {
  readonly targetPosition: number;
  readonly siblingUpdates: readonly { readonly id: string; readonly position: number }[];
}

/** Validates 1-level Story -> Tasks hierarchy invariants on create and update. */
export const assertTaskHierarchyRules = async (
  repo: TaskRepo,
  tenantId: string,
  productId: string,
  params: {
    readonly taskId?: string;
    readonly currentType?: TaskType;
    readonly currentParentId?: string | null;
    readonly nextType: TaskType;
    readonly nextParentId: string | null;
  },
): Promise<void> => {
  if (params.nextType === TASK_TYPES.STORY && params.nextParentId !== null) {
    throw TaskError.storyCannotHaveParent();
  }

  if (params.taskId && params.currentType === TASK_TYPES.STORY && params.nextType === TASK_TYPES.TASK) {
    const childCount = await repo.countChildren(tenantId, productId, params.taskId);
    if (childCount > 0) {
      throw TaskError.storyHasChildTasks();
    }
  }

  const isParentChanged = params.taskId === undefined || params.nextParentId !== params.currentParentId;
  if (params.nextParentId !== null && isParentChanged) {
    if (params.taskId !== undefined && params.nextParentId === params.taskId) {
      throw TaskError.parentMustBeStory();
    }
    const parent = await repo.findById(tenantId, productId, params.nextParentId);
    if (!parent || parent.type !== TASK_TYPES.STORY) {
      throw TaskError.parentMustBeStory();
    }
  }
};

/** Computes target slot position and sibling re-indexing updates for intra/cross-column moves. */
export const planColumnReorder = async (
  repo: TaskRepo,
  tenantId: string,
  productId: string,
  current: TaskRecord,
  nextStatus: TaskStatus,
  requestedPosition: number | undefined,
): Promise<ReorderPlan> => {
  const destColumn = await repo.findColumnOrder(tenantId, productId, nextStatus);
  const destMap = new Map(destColumn.map((item) => [item.id, item.position]));
  const requestedIndex = requestedPosition ?? destColumn.length;
  const reorderedDest = reorderColumnIds(
    destColumn.map((item) => item.id),
    current.id,
    requestedIndex,
  );
  const targetPosition = reorderedDest.indexOf(current.id);
  const targetSiblingUpdates = diffPositionUpdates(destMap, reorderedDest).filter((u) => u.id !== current.id);

  if (nextStatus === current.status) {
    return { targetPosition, siblingUpdates: targetSiblingUpdates };
  }

  const sourceColumn = await repo.findColumnOrder(tenantId, productId, current.status);
  const sourceMap = new Map(sourceColumn.map((item) => [item.id, item.position]));
  const compactedSource = sourceColumn.map((item) => item.id).filter((id) => id !== current.id);
  const sourceSiblingUpdates = diffPositionUpdates(sourceMap, compactedSource);
  return { targetPosition, siblingUpdates: [...sourceSiblingUpdates, ...targetSiblingUpdates] };
};

/** Projects a TaskRecord into a comparable TaskActivitySnapshot for activity diffing. */
export const toTaskSnapshot = (record: TaskRecord): TaskActivitySnapshot => ({
  type: record.type,
  parentKey: record.parentKey,
  title: record.title,
  description: record.description,
  status: record.status,
  priority: record.priority,
  assigneeId: record.assignee?.id ?? null,
  assigneeName: record.assignee?.fullName ?? null,
  dueOn: record.dueOn,
});
