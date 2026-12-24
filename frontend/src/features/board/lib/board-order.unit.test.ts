import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { TASK_PRIORITIES, TASK_STATUSES, TASK_TYPES, type TaskResponse } from '@teamloop/contracts';

import { applyOptimisticTaskMove, resolveDropTargetIndex, sortColumnTasks } from './board-order';

const makeTask = (id: string, status: TaskResponse['status'], position: number): TaskResponse => ({
  id,
  productId: 'prod-1',
  productCode: 'CRN',
  productName: 'Carenote',
  number: position + 1,
  key: `CRN-${position + 1}`,
  type: TASK_TYPES.TASK,
  parentId: null,
  parentKey: null,
  parentTitle: null,
  title: id,
  description: '',
  status,
  priority: TASK_PRIORITIES.MEDIUM,
  position,
  assignee: null,
  dueOn: null,
  createdBy: null,
  commentCount: 0,
  checklistTotal: 0,
  checklistCompleted: 0,
  childTotal: 0,
  childDone: 0,
  version: 0,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
});

void describe('board-order', () => {
  void it('resolves intra-column reorder target index and returns null for no-op drops', () => {
    const a = makeTask('a', TASK_STATUSES.TODO, 0);
    const b = makeTask('b', TASK_STATUSES.TODO, 1);
    const c = makeTask('c', TASK_STATUSES.TODO, 2);
    const col = [a, b, c];

    assert.equal(
      resolveDropTargetIndex({
        allColumnTasks: col,
        visibleColumnTasks: col,
        movingTask: a,
        targetStatus: TASK_STATUSES.TODO,
        visibleGapIndex: 1,
      }),
      null,
    );
    assert.equal(
      resolveDropTargetIndex({
        allColumnTasks: col,
        visibleColumnTasks: col,
        movingTask: c,
        targetStatus: TASK_STATUSES.TODO,
        visibleGapIndex: 0,
      }),
      0,
    );
  });

  void it('re-indexes source and destination columns cleanly on cross-column optimistic move', () => {
    const a = makeTask('a', TASK_STATUSES.BACKLOG, 0);
    const b = makeTask('b', TASK_STATUSES.BACKLOG, 1);
    const c = makeTask('c', TASK_STATUSES.TODO, 0);

    const next = applyOptimisticTaskMove([a, b, c], 'a', TASK_STATUSES.TODO, 0);
    const todo = sortColumnTasks(next.filter((t) => t.status === TASK_STATUSES.TODO));
    const backlog = sortColumnTasks(next.filter((t) => t.status === TASK_STATUSES.BACKLOG));

    assert.deepEqual(
      todo.map((t) => [t.id, t.position]),
      [
        ['a', 0],
        ['c', 1],
      ],
    );
    assert.deepEqual(
      backlog.map((t) => [t.id, t.position]),
      [['b', 0]],
    );
  });
});
