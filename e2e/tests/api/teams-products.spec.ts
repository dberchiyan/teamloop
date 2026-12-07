import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';
import type {
  ApiErrorResponse,
  MemberResponse,
  ProductListResponse,
  ProductResponse,
  TeamListResponse,
  TeamResponse,
} from '@teamloop/contracts';

import { ApiClient } from '../../support/client.js';
import { resetRateLimits } from '../../support/db.js';

test.describe.serial('Teams & Products API policies and RLS isolation', () => {
  const tag = randomUUID().slice(0, 8);
  const password = 'Password123!';

  const pmA = new ApiClient();
  const devOnTeam = new ApiClient();
  const qaOffTeam = new ApiClient();
  const pmB = new ApiClient();

  let devId = '';
  let qaId = '';
  let teamId = '';
  let productId = '';

  test.beforeAll(async () => {
    await resetRateLimits();

    const regA = await pmA.post('/api/v1/auth/register', {
      workspaceName: `Tenant A ${tag}`,
      fullName: 'PM Alpha',
      email: `pma-${tag}@teamloop.test`,
      password,
    });
    expect(regA.status).toBe(201);

    const regB = await pmB.post('/api/v1/auth/register', {
      workspaceName: `Tenant B ${tag}`,
      fullName: 'PM Beta',
      email: `pmb-${tag}@teamloop.test`,
      password,
    });
    expect(regB.status).toBe(201);

    const devRes = await pmA.post<MemberResponse>('/api/v1/members', {
      fullName: 'Dev Member',
      email: `dev-${tag}@teamloop.test`,
      password,
      role: 'developer',
    });
    expect(devRes.status).toBe(201);
    devId = devRes.body.id;

    const qaRes = await pmA.post<MemberResponse>('/api/v1/members', {
      fullName: 'QA Member',
      email: `qa-${tag}@teamloop.test`,
      password,
      role: 'qa',
    });
    expect(qaRes.status).toBe(201);
    qaId = qaRes.body.id;

    expect((await devOnTeam.login(`dev-${tag}@teamloop.test`, password)).status).toBe(200);
    expect((await qaOffTeam.login(`qa-${tag}@teamloop.test`, password)).status).toBe(200);
  });

  test('PM manages teams and products while developer/QA cannot create them', async () => {
    const forbiddenTeam = await devOnTeam.post<ApiErrorResponse>('/api/v1/teams', {
      name: `Blocked ${tag}`,
      description: '',
    });
    expect(forbiddenTeam.status).toBe(403);

    const createdTeam = await pmA.post<TeamResponse>('/api/v1/teams', {
      name: `Core ${tag}`,
      description: 'Core engineering squad',
      memberIds: [devId],
    });
    expect(createdTeam.status).toBe(201);
    expect(createdTeam.body.members.map((m) => m.id)).toContain(devId);
    teamId = createdTeam.body.id;

    const forbiddenProduct = await devOnTeam.post<ApiErrorResponse>('/api/v1/products', {
      code: 'BLK',
      name: 'Blocked Product',
      teamId,
    });
    expect(forbiddenProduct.status).toBe(403);

    const createdProduct = await pmA.post<ProductResponse>('/api/v1/products', {
      code: 'ALP',
      name: `Alpha Web ${tag}`,
      description: 'Main workspace product',
      teamId,
    });
    expect(createdProduct.status).toBe(201);
    expect(createdProduct.body.code).toBe('ALP');
    productId = createdProduct.body.id;

    // Duplicate code yields 409 naming the field.
    const dupCode = await pmA.post<ApiErrorResponse>('/api/v1/products', {
      code: 'ALP',
      name: 'Duplicate Code',
      teamId,
    });
    expect(dupCode.status).toBe(409);
    expect(dupCode.body.details?.[0]?.field).toBe('code');
  });

  test('enforces team scoping (403) and cross-tenant RLS isolation (404 & empty lists)', async () => {
    const devList = await devOnTeam.get<ProductListResponse>('/api/v1/products');
    expect(devList.status).toBe(200);
    expect(devList.body.items.map((p) => p.id)).toContain(productId);

    const qaList = await qaOffTeam.get<ProductListResponse>('/api/v1/products');
    expect(qaList.status).toBe(200);
    expect(qaList.body.items).toHaveLength(0);

    const qaGet = await qaOffTeam.get<ApiErrorResponse>(`/api/v1/products/${productId}`);
    expect(qaGet.status).toBe(403);

    // SEC-5 & E2E-10: Foreign tenant PM gets 404 on tenant A resources and 0 items in lists.
    const foreignProduct = await pmB.get<ApiErrorResponse>(`/api/v1/products/${productId}`);
    expect(foreignProduct.status).toBe(404);

    const foreignTeam = await pmB.get<ApiErrorResponse>(`/api/v1/teams/${teamId}`);
    expect(foreignTeam.status).toBe(404);

    const foreignMember = await pmB.patch<ApiErrorResponse>(`/api/v1/members/${qaId}`, {
      fullName: 'Hijacked',
      version: 0,
    });
    expect(foreignMember.status).toBe(404);

    const pmBProducts = await pmB.get<ProductListResponse>('/api/v1/products');
    expect(pmBProducts.status).toBe(200);
    expect(pmBProducts.body.items).toHaveLength(0);

    const pmBTeams = await pmB.get<TeamListResponse>('/api/v1/teams');
    expect(pmBTeams.status).toBe(200);
    expect(pmBTeams.body.items).toHaveLength(0);
  });
});
