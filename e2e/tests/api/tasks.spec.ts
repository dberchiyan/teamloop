import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';
import {
  type ApiErrorResponse,
  type MemberResponse,
  type ProductResponse,
  TASK_STATUS_VALUES,
  type TaskBoardResponse,
  type TaskChecklistItemResponse,
  type TaskCommentResponse,
  type TaskResponse,
  type TaskTimelineResponse,
  type TeamResponse,
} from '@teamloop/contracts';

import { ApiClient } from '../../support/client.js';
import { resetRateLimits } from '../../support/db.js';

test.describe.serial('Product Board Tasks API', () => {
  const tag = randomUUID().slice(0, 8);
  const password = 'Password123!';

  const pm = new ApiClient();
  const dev = new ApiClient();
  const qa = new ApiClient();
  const outsider = new ApiClient();
  const foreignPm = new ApiClient();

  let devId = '';
  let qaId = '';
  let productId = '';
  let devTaskId = '';
  let devTaskVersion = 0;

  test.beforeAll(async () => {
    await resetRateLimits();

    expect(
      (
        await pm.post('/api/v1/auth/register', {
          workspaceName: `Board Studio ${tag}`,
          fullName: 'PM Lead',
          email: `bpm-${tag}@teamloop.test`,
          password,
        })
      ).status,
    ).toBe(201);

    expect(
      (
        await foreignPm.post('/api/v1/auth/register', {
          workspaceName: `Foreign Studio ${tag}`,
          fullName: 'Foreign PM',
          email: `fpm-${tag}@teamloop.test`,
          password,
        })
      ).status,
    ).toBe(201);

    const devRes = await pm.post<MemberResponse>('/api/v1/members', {
      fullName: 'Taras Dev',
      email: `bdev-${tag}@teamloop.test`,
      password,
      role: 'developer',
    });
    devId = devRes.body.id;

    const qaRes = await pm.post<MemberResponse>('/api/v1/members', {
      fullName: 'Olena QA',
      email: `bqa-${tag}@teamloop.test`,
      password,
      role: 'qa',
    });
    qaId = qaRes.body.id;

    await pm.post<MemberResponse>('/api/v1/members', {
      fullName: 'Outside Dev',
      email: `bout-${tag}@teamloop.test`,
      password,
      role: 'developer',
    });

    const team = await pm.post<TeamResponse>('/api/v1/teams', {
      name: `Delivery ${tag}`,
      description: 'Board team',
      memberIds: [devId, qaId],
    });
    expect(team.status).toBe(201);

    const product = await pm.post<ProductResponse>('/api/v1/products', {
      code: 'BRD',
      name: `Board App ${tag}`,
      teamId: team.body.id,
    });
    expect(product.status).toBe(201);
    productId = product.body.id;

    expect((await dev.login(`bdev-${tag}@teamloop.test`, password)).status).toBe(200);
    expect((await qa.login(`bqa-${tag}@teamloop.test`, password)).status).toBe(200);
    expect((await outsider.login(`bout-${tag}@teamloop.test`, password)).status).toBe(200);
  });

  test('any team member (PM, Dev, QA) can create tasks with sequential keys while outsiders get 403/404', async () => {
    const t1 = await dev.post<TaskResponse>(`/api/v1/products/${productId}/tasks`, {
      title: 'Implement API pagination',
      status: 'backlog',
      priority: 'high',
      assigneeId: devId,
    });
    expect(t1.status).toBe(201);
    expect(t1.body.key).toBe('BRD-1');
    devTaskId = t1.body.id;
    devTaskVersion = t1.body.version;

    const t2 = await qa.post<TaskResponse>(`/api/v1/products/${productId}/tasks`, {
      title: 'Verify board keyboard navigation',
      status: 'todo',
      priority: 'urgent',
      assigneeId: qaId,
    });
    expect(t2.status).toBe(201);
    expect(t2.body.key).toBe('BRD-2');

    const blocked = await outsider.post<ApiErrorResponse>(`/api/v1/products/${productId}/tasks`, {
      title: 'Unauthorized task',
    });
    expect(blocked.status).toBe(403);

    const foreign = await foreignPm.get<ApiErrorResponse>(`/api/v1/products/${productId}/tasks`);
    expect(foreign.status).toBe(404);
  });

  test('transitions task across all 5 columns and enforces optimistic version lock (409)', async () => {
    let version = devTaskVersion;
    for (const nextStatus of TASK_STATUS_VALUES.slice(1)) {
      const moved = await dev.patch<TaskResponse>(`/api/v1/products/${productId}/tasks/${devTaskId}`, {
        status: nextStatus,
        position: 0,
        version,
      });
      expect(moved.status).toBe(200);
      expect(moved.body.status).toBe(nextStatus);
      expect(moved.body.version).toBe(version + 1);
      version = moved.body.version;
    }

    // Stale version fails with 409 CONCURRENT_MODIFICATION.
    const stale = await qa.patch<ApiErrorResponse>(`/api/v1/products/${productId}/tasks/${devTaskId}`, {
      title: 'Stale write',
      version: 0,
    });
    expect(stale.status).toBe(409);
    expect(stale.body.code).toBe('CONCURRENT_MODIFICATION');

    const board = await pm.get<TaskBoardResponse>(`/api/v1/products/${productId}/tasks`);
    expect(board.status).toBe(200);
    expect(board.body.total).toBe(2);
  });

  test('records activity history, enforces comment CRUD + ownership/isolation, and supports intra-column reorder', async () => {
    const t3 = await dev.post<TaskResponse>(`/api/v1/products/${productId}/tasks`, {
      title: 'Reorder target task',
      status: 'todo',
      priority: 'low',
    });
    expect(t3.status).toBe(201);
    expect(t3.body.position).toBe(1);

    // Move BRD-3 ahead of BRD-2 inside the same `todo` column.
    const reordered = await dev.patch<TaskResponse>(`/api/v1/products/${productId}/tasks/${t3.body.id}`, {
      status: 'todo',
      position: 0,
      version: t3.body.version,
    });
    expect(reordered.status).toBe(200);
    expect(reordered.body.position).toBe(0);

    const todoBoard = await pm.get<TaskBoardResponse>(`/api/v1/products/${productId}/tasks?status=todo`);
    expect(todoBoard.status).toBe(200);
    expect(todoBoard.body.items.map((item) => item.id)[0]).toBe(t3.body.id);

    // Validation rejects blank comment body with field detail.
    const invalidComment = await dev.post<ApiErrorResponse>(
      `/api/v1/products/${productId}/tasks/${devTaskId}/comments`,
      { body: '   ' },
    );
    expect(invalidComment.status).toBe(400);
    expect(invalidComment.body.details?.some((d) => d.field === 'body')).toBe(true);

    // Outsider gets 403; foreign tenant gets 404 on timeline and comments.
    expect(
      (await outsider.get<ApiErrorResponse>(`/api/v1/products/${productId}/tasks/${devTaskId}/timeline`)).status,
    ).toBe(403);
    expect(
      (await foreignPm.get<ApiErrorResponse>(`/api/v1/products/${productId}/tasks/${devTaskId}/timeline`)).status,
    ).toBe(404);

    // Dev posts a comment; QA cannot delete it (403); Dev deletes own comment (204).
    const createdComment = await dev.post<TaskCommentResponse>(
      `/api/v1/products/${productId}/tasks/${devTaskId}/comments`,
      { body: 'Verified pagination cursor edge case.' },
    );
    expect(createdComment.status).toBe(201);
    expect(createdComment.body.author?.id).toBe(devId);

    const timeline = await qa.get<TaskTimelineResponse>(`/api/v1/products/${productId}/tasks/${devTaskId}/timeline`);
    expect(timeline.status).toBe(200);
    expect(timeline.body.comments.some((c) => c.id === createdComment.body.id)).toBe(true);
    expect(timeline.body.activities.some((a) => a.action === 'created')).toBe(true);
    expect(timeline.body.activities.some((a) => a.action === 'status_changed')).toBe(true);

    const taskWithCount = await pm.get<TaskResponse>(`/api/v1/products/${productId}/tasks/${devTaskId}`);
    expect(taskWithCount.status).toBe(200);
    expect(taskWithCount.body.commentCount).toBe(1);

    const qaDeleteForeignComment = await qa.delete<ApiErrorResponse>(
      `/api/v1/products/${productId}/tasks/${devTaskId}/comments/${createdComment.body.id}`,
    );
    expect(qaDeleteForeignComment.status).toBe(403);

    const foreignDeleteComment = await foreignPm.delete<ApiErrorResponse>(
      `/api/v1/products/${productId}/tasks/${devTaskId}/comments/${createdComment.body.id}`,
    );
    expect(foreignDeleteComment.status).toBe(404);

    const devDeleteComment = await dev.delete(
      `/api/v1/products/${productId}/tasks/${devTaskId}/comments/${createdComment.body.id}`,
    );
    expect(devDeleteComment.status).toBe(204);

    // Checklist CRUD, completion counters, validation, and isolation.
    const invalidItem = await qa.post<ApiErrorResponse>(`/api/v1/products/${productId}/tasks/${devTaskId}/checklist`, {
      title: '   ',
    });
    expect(invalidItem.status).toBe(400);
    expect(invalidItem.body.details?.some((d) => d.field === 'title')).toBe(true);

    expect(
      (
        await outsider.post<ApiErrorResponse>(`/api/v1/products/${productId}/tasks/${devTaskId}/checklist`, {
          title: 'Unauthorized item',
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await foreignPm.post<ApiErrorResponse>(`/api/v1/products/${productId}/tasks/${devTaskId}/checklist`, {
          title: 'Foreign tenant item',
        })
      ).status,
    ).toBe(404);

    const c1 = await qa.post<TaskChecklistItemResponse>(`/api/v1/products/${productId}/tasks/${devTaskId}/checklist`, {
      title: 'Check mobile layout',
    });
    expect(c1.status).toBe(201);
    expect(c1.body.isCompleted).toBe(false);

    const c2 = await dev.post<TaskChecklistItemResponse>(`/api/v1/products/${productId}/tasks/${devTaskId}/checklist`, {
      title: 'Verify dark mode contrast',
    });
    expect(c2.status).toBe(201);

    const toggled = await qa.patch<TaskChecklistItemResponse>(
      `/api/v1/products/${productId}/tasks/${devTaskId}/checklist/${c1.body.id}`,
      { isCompleted: true },
    );
    expect(toggled.status).toBe(200);
    expect(toggled.body.isCompleted).toBe(true);

    const taskWithChecklist = await pm.get<TaskResponse>(`/api/v1/products/${productId}/tasks/${devTaskId}`);
    expect(taskWithChecklist.status).toBe(200);
    expect(taskWithChecklist.body.checklistTotal).toBe(2);
    expect(taskWithChecklist.body.checklistCompleted).toBe(1);

    expect(
      (
        await foreignPm.delete<ApiErrorResponse>(
          `/api/v1/products/${productId}/tasks/${devTaskId}/checklist/${c1.body.id}`,
        )
      ).status,
    ).toBe(404);
    expect((await qa.delete(`/api/v1/products/${productId}/tasks/${devTaskId}/checklist/${c2.body.id}`)).status).toBe(
      204,
    );
  });

  test('enforces story hierarchy rules (only story can hold child tasks, no nested stories, locked downgrade)', async () => {
    const story = await pm.post<TaskResponse>(`/api/v1/products/${productId}/tasks`, {
      type: 'story',
      title: 'Checkout Story',
      status: 'in_progress',
      priority: 'high',
    });
    expect(story.status).toBe(201);
    expect(story.body.type).toBe('story');

    // A regular task cannot be a parent (422).
    const taskAsParent = await dev.post<ApiErrorResponse>(`/api/v1/products/${productId}/tasks`, {
      type: 'task',
      parentId: devTaskId,
      title: 'Invalid child under task',
    });
    expect(taskAsParent.status).toBe(422);
    expect(taskAsParent.body.code).toBe('BUSINESS_RULE_VIOLATED');

    // A story cannot be nested inside another story (422).
    const nestedStory = await pm.post<ApiErrorResponse>(`/api/v1/products/${productId}/tasks`, {
      type: 'story',
      parentId: story.body.id,
      title: 'Nested story',
    });
    expect(nestedStory.status).toBe(422);
    expect(nestedStory.body.code).toBe('BUSINESS_RULE_VIOLATED');

    // Create child task inside the story.
    const child = await dev.post<TaskResponse>(`/api/v1/products/${productId}/tasks`, {
      type: 'task',
      parentId: story.body.id,
      title: 'Stripe webhook handler',
      status: 'done',
    });
    expect(child.status).toBe(201);
    expect(child.body.parentId).toBe(story.body.id);
    expect(child.body.parentKey).toBe(story.body.key);

    // Story reports childTotal/childDone and exposes children in timeline.
    const fetchedStory = await pm.get<TaskResponse>(`/api/v1/products/${productId}/tasks/${story.body.id}`);
    expect(fetchedStory.status).toBe(200);
    expect(fetchedStory.body.childTotal).toBe(1);
    expect(fetchedStory.body.childDone).toBe(1);

    const storyTimeline = await pm.get<TaskTimelineResponse>(
      `/api/v1/products/${productId}/tasks/${story.body.id}/timeline`,
    );
    expect(storyTimeline.status).toBe(200);
    expect(storyTimeline.body.children.map((item) => item.id)).toContain(child.body.id);

    // Cannot downgrade a story that still has child tasks (422).
    const downgradeBlocked = await pm.patch<ApiErrorResponse>(`/api/v1/products/${productId}/tasks/${story.body.id}`, {
      type: 'task',
      version: fetchedStory.body.version,
    });
    expect(downgradeBlocked.status).toBe(422);
    expect(downgradeBlocked.body.code).toBe('BUSINESS_RULE_VIOLATED');

    // Unlink child, then downgrade succeeds.
    const unlinked = await dev.patch<TaskResponse>(`/api/v1/products/${productId}/tasks/${child.body.id}`, {
      parentId: null,
      version: child.body.version,
    });
    expect(unlinked.status).toBe(200);
    expect(unlinked.body.parentId).toBeNull();

    const downgraded = await pm.patch<TaskResponse>(`/api/v1/products/${productId}/tasks/${story.body.id}`, {
      type: 'task',
      version: fetchedStory.body.version,
    });
    expect(downgraded.status).toBe(200);
    expect(downgraded.body.type).toBe('task');
  });

  test('enforces task deletion ownership (other member 403, creator 204)', async () => {
    const qaDeleteDevTask = await qa.delete<ApiErrorResponse>(`/api/v1/products/${productId}/tasks/${devTaskId}`);
    expect(qaDeleteDevTask.status).toBe(403);

    const devDeleteOwn = await dev.delete(`/api/v1/products/${productId}/tasks/${devTaskId}`);
    expect(devDeleteOwn.status).toBe(204);
  });
});
