import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { TASK_PRIORITIES, TASK_STATUSES, TASK_TYPES, type TaskResponse } from '@teamloop/contracts';

import { buildStoryAccentMap, getTaskStoryAccent, getTaskStoryFamilyId } from './story-accent';

const makeTask = (overrides: Partial<TaskResponse>): TaskResponse => ({
  id: '00000000-0000-0000-0000-000000000001',
  productId: '00000000-0000-0000-0000-000000000100',
  productCode: 'CRN',
  productName: 'Carenote',
  number: 1,
  key: 'CRN-1',
  type: TASK_TYPES.TASK,
  parentId: null,
  parentKey: null,
  parentTitle: null,
  title: 'Task',
  description: '',
  status: TASK_STATUSES.BACKLOG,
  priority: TASK_PRIORITIES.MEDIUM,
  position: 0,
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
  ...overrides,
});

void describe('story-accent', () => {
  void it('assigns deterministic non-colliding slots ordered by creation time and shares slot with child tasks', () => {
    const storyB = makeTask({
      id: 'story-b',
      type: TASK_TYPES.STORY,
      createdAt: '2026-12-02T10:00:00.000Z',
    });
    const storyA = makeTask({
      id: 'story-a',
      type: TASK_TYPES.STORY,
      createdAt: '2026-12-01T10:00:00.000Z',
    });
    const childOfA = makeTask({ id: 'child-a', parentId: 'story-a', parentKey: 'CRN-9' });
    const standalone = makeTask({ id: 'standalone' });

    const map = buildStoryAccentMap([storyB, childOfA, standalone, storyA]);

    assert.equal(getTaskStoryAccent(storyA, map)?.slot, 0);
    assert.equal(getTaskStoryAccent(childOfA, map)?.slot, 0);
    assert.equal(getTaskStoryAccent(storyB, map)?.slot, 1);
    assert.equal(getTaskStoryAccent(standalone, map), null);
    assert.equal(getTaskStoryFamilyId(storyA), 'story-a');
    assert.equal(getTaskStoryFamilyId(childOfA), 'story-a');
    assert.equal(getTaskStoryFamilyId(standalone), null);
  });
});
