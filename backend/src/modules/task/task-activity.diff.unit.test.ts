import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { TASK_ACTIVITY_ACTIONS, TASK_PRIORITIES, TASK_STATUSES, TASK_TYPES } from '@teamloop/contracts';

import { buildTaskActivityDiffs, type TaskActivitySnapshot } from './task-activity.diff.js';

const base: TaskActivitySnapshot = {
  type: TASK_TYPES.TASK,
  parentKey: null,
  title: 'Ship board drag and drop',
  description: 'Support exact intra-column positioning.',
  status: TASK_STATUSES.TODO,
  priority: TASK_PRIORITIES.MEDIUM,
  assigneeId: '0194b8c0-0000-7000-8000-000000000102',
  assigneeName: 'Ethan Caldwell',
  dueOn: '2026-12-20',
};

void describe('buildTaskActivityDiffs', () => {
  void it('returns an empty list when no tracked fields changed', () => {
    assert.deepEqual(buildTaskActivityDiffs(base, { ...base }), []);
  });

  void it('records type, parent, status, priority, assignee, due date, title, and description changes', () => {
    const diffs = buildTaskActivityDiffs(base, {
      type: TASK_TYPES.STORY,
      parentKey: 'WRK-11',
      title: 'Ship exact Kanban DnD',
      description: 'Updated acceptance criteria.',
      status: TASK_STATUSES.IN_REVIEW,
      priority: TASK_PRIORITIES.HIGH,
      assigneeId: null,
      assigneeName: null,
      dueOn: null,
    });

    assert.deepEqual(diffs, [
      { action: TASK_ACTIVITY_ACTIONS.TYPE_CHANGED, fromValue: 'task', toValue: 'story' },
      { action: TASK_ACTIVITY_ACTIONS.PARENT_CHANGED, fromValue: null, toValue: 'WRK-11' },
      { action: TASK_ACTIVITY_ACTIONS.STATUS_CHANGED, fromValue: 'todo', toValue: 'in_review' },
      { action: TASK_ACTIVITY_ACTIONS.PRIORITY_CHANGED, fromValue: 'medium', toValue: 'high' },
      { action: TASK_ACTIVITY_ACTIONS.ASSIGNEE_CHANGED, fromValue: 'Ethan Caldwell', toValue: null },
      { action: TASK_ACTIVITY_ACTIONS.DUE_DATE_CHANGED, fromValue: '2026-12-20', toValue: null },
      {
        action: TASK_ACTIVITY_ACTIONS.TITLE_CHANGED,
        fromValue: 'Ship board drag and drop',
        toValue: 'Ship exact Kanban DnD',
      },
      { action: TASK_ACTIVITY_ACTIONS.DESCRIPTION_CHANGED, fromValue: null, toValue: null },
    ]);
  });
});
