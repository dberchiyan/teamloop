import { type AuthUser, HTTP_STATUS, type LoginRequest, type RegisterRequest } from '@teamloop/contracts';

import { apiClient, unwrap } from '@/shared/api/client';

/** QRY-11: Auth feature API calls over the shared typed openapi-fetch client. */
export const authApi = {
  async me(signal?: AbortSignal): Promise<AuthUser | null> {
    const res = await apiClient.GET('/api/v1/auth/me', {
      ...(signal ? { signal } : {}),
    });
    if (res.response.status === HTTP_STATUS.UNAUTHORIZED) {
      return null;
    }
    return unwrap(res);
  },

  async login(body: LoginRequest): Promise<AuthUser> {
    const res = await apiClient.POST('/api/v1/auth/login', { body });
    return unwrap(res);
  },

  async register(body: RegisterRequest): Promise<AuthUser> {
    const res = await apiClient.POST('/api/v1/auth/register', { body });
    return unwrap(res);
  },

  async logout(): Promise<void> {
    const res = await apiClient.POST('/api/v1/auth/logout');
    unwrap(res);
  },
} as const;
