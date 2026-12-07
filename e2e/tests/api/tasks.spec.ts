import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';
import {
  type ApiErrorResponse,
  type MemberResponse,
  type ProductResponse,
  TASK_STATUS_VALUES,
  type TaskBoardResponse,
  type TaskResponse,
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

  test('enforces task deletion ownership (other member 403, creator 204)', async () => {
    const qaDeleteDevTask = await qa.delete<ApiErrorResponse>(`/api/v1/products/${productId}/tasks/${devTaskId}`);
    expect(qaDeleteDevTask.status).toBe(403);

    const devDeleteOwn = await dev.delete(`/api/v1/products/${productId}/tasks/${devTaskId}`);
    expect(devDeleteOwn.status).toBe(204);
  });
});
