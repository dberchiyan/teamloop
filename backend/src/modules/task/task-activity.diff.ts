import {
  TASK_ACTIVITY_ACTIONS,
  TASK_LIMITS,
  type TaskActivityAction,
  type TaskPriority,
  type TaskStatus,
  type TaskType,
} from '@teamloop/contracts';

export interface TaskActivitySnapshot {
  readonly type: TaskType;
  readonly parentKey: string | null;
  readonly title: string;
  readonly description: string;
  readonly status: TaskStatus;
  readonly priority: TaskPriority;
  readonly assigneeId: string | null;
  readonly assigneeName: string | null;
  readonly dueOn: string | null;
}

export interface PendingTaskActivity {
  readonly action: TaskActivityAction;
  readonly fromValue: string | null;
  readonly toValue: string | null;
}

const truncateValue = (value: string | null): string | null => {
  if (value === null) {
    return null;
  }
  if (value.length <= TASK_LIMITS.ACTIVITY_VALUE_MAX) {
    return value;
  }
  return `${value.slice(0, TASK_LIMITS.ACTIVITY_VALUE_MAX - 1)}…`;
};

/** Pure helper computing immutable activity entries between before/after task snapshots. */
export const buildTaskActivityDiffs = (
  before: TaskActivitySnapshot,
  after: TaskActivitySnapshot,
): readonly PendingTaskActivity[] => {
  const events: PendingTaskActivity[] = [];

  if (before.type !== after.type) {
    events.push({
      action: TASK_ACTIVITY_ACTIONS.TYPE_CHANGED,
      fromValue: before.type,
      toValue: after.type,
    });
  }

  if (before.parentKey !== after.parentKey) {
    events.push({
      action: TASK_ACTIVITY_ACTIONS.PARENT_CHANGED,
      fromValue: before.parentKey,
      toValue: after.parentKey,
    });
  }

  if (before.status !== after.status) {
    events.push({
      action: TASK_ACTIVITY_ACTIONS.STATUS_CHANGED,
      fromValue: before.status,
      toValue: after.status,
    });
  }

  if (before.priority !== after.priority) {
    events.push({
      action: TASK_ACTIVITY_ACTIONS.PRIORITY_CHANGED,
      fromValue: before.priority,
      toValue: after.priority,
    });
  }

  if (before.assigneeId !== after.assigneeId) {
    events.push({
      action: TASK_ACTIVITY_ACTIONS.ASSIGNEE_CHANGED,
      fromValue: truncateValue(before.assigneeName),
      toValue: truncateValue(after.assigneeName),
    });
  }

  if (before.dueOn !== after.dueOn) {
    events.push({
      action: TASK_ACTIVITY_ACTIONS.DUE_DATE_CHANGED,
      fromValue: before.dueOn,
      toValue: after.dueOn,
    });
  }

  if (before.title !== after.title) {
    events.push({
      action: TASK_ACTIVITY_ACTIONS.TITLE_CHANGED,
      fromValue: truncateValue(before.title),
      toValue: truncateValue(after.title),
    });
  }

  if (before.description !== after.description) {
    events.push({
      action: TASK_ACTIVITY_ACTIONS.DESCRIPTION_CHANGED,
      fromValue: null,
      toValue: null,
    });
  }

  return events;
};
