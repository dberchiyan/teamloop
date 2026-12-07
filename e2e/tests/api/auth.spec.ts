import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';
import type { ApiErrorResponse, AuthUser } from '@teamloop/contracts';

import { ApiClient } from '../../support/client.js';
import { resetRateLimits } from '../../support/db.js';

test.describe.serial('Auth API', () => {
  const tag = randomUUID().slice(0, 8);
  const email = `pm-${tag}@teamloop.test`;
  const password = 'Password123!';

  test.beforeAll(async () => {
    await resetRateLimits();
  });

  test('registers workspace, enforces CSRF, supports login and logout revocation', async () => {
    const anon = new ApiClient();
    const unauthMe = await anon.get<ApiErrorResponse>('/api/v1/auth/me');
    expect(unauthMe.status).toBe(401);
    expect(unauthMe.body.code).toBe('UNAUTHORIZED');

    const client = new ApiClient();
    const reg = await client.post<AuthUser>('/api/v1/auth/register', {
      workspaceName: `Studio ${tag}`,
      fullName: 'Marta Koval',
      email,
      password,
    });
    expect(reg.status).toBe(201);
    expect(reg.headers.get('cache-control')).toBe('no-store');
    expect(reg.body.email).toBe(email);
    expect(reg.body.role).toBe('project_manager');
    expect(client.getCookie('XSRF-TOKEN')).toBeTruthy();

    const me = await client.get<AuthUser>('/api/v1/auth/me');
    expect(me.status).toBe(200);
    expect(me.headers.get('cache-control')).toBe('no-store');
    expect(me.body.idleTimeoutMinutes).toBeGreaterThan(0);

    // AUTH-5: Unsafe authenticated request without X-XSRF-TOKEN must fail with 403.
    const noCsrf = await client.post<ApiErrorResponse>(
      '/api/v1/teams',
      { name: `Team ${tag}`, description: '' },
      { skipCsrf: true },
    );
    expect(noCsrf.status).toBe(403);
    expect(noCsrf.body.code).toBe('FORBIDDEN');

    const logout = await client.logout();
    expect(logout.status).toBe(204);

    const afterLogout = await client.get<ApiErrorResponse>('/api/v1/auth/me');
    expect(afterLogout.status).toBe(401);

    const wrongPw = await client.login(email, 'WrongPassword999!');
    expect(wrongPw.status).toBe(401);

    const relogin = await client.login(email, password);
    expect(relogin.status).toBe(200);
  });
});
