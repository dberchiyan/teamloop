import { ApiErrorResponseSchema, HTTP_STATUS } from '@teamloop/contracts';
import createClient, { type Middleware } from 'openapi-fetch';

import { env } from '../config/env';
import type { paths } from '../types/api';
import { ApiError, createNetworkError } from './api-error';

const API_TIMEOUT_MS = 15_000;
const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const XSRF_COOKIE_NAME = 'XSRF-TOKEN';

type SessionLostHandler = () => void;
type ApiActivityListener = (timestampMs: number) => void;

let sessionLostHandler: SessionLostHandler | undefined;
const activityListeners = new Set<ApiActivityListener>();
let lastApiActivityAt = Date.now();

/** NAV-3: Register global handler invoked when an authenticated request receives 401. */
export const setSessionLostHandler = (handler: SessionLostHandler | undefined): void => {
  sessionLostHandler = handler;
};

/** NAV-3: Subscribe to successful API response timestamps for idle-session tracking. */
export const subscribeApiActivity = (listener: ApiActivityListener): (() => void) => {
  activityListeners.add(listener);
  return () => {
    activityListeners.delete(listener);
  };
};

/** NAV-3: Return the timestamp of the most recent authenticated API response. */
export const getLastApiActivityAt = (): number => lastApiActivityAt;

const recordApiActivity = (): void => {
  lastApiActivityAt = Date.now();
  for (const listener of activityListeners) {
    listener(lastApiActivityAt);
  }
};

const readCookie = (name: string): string | undefined => {
  const pairs = document.cookie.split(';');
  for (const pair of pairs) {
    const [rawKey, ...rest] = pair.trim().split('=');
    if (rawKey === name) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return undefined;
};

const authAndTimeoutMiddleware: Middleware = {
  onRequest({ request }) {
    request.headers.set('Accept-Language', document.documentElement.lang || 'en');
    if (UNSAFE_METHODS.has(request.method.toUpperCase())) {
      const xsrf = readCookie(XSRF_COOKIE_NAME);
      if (xsrf) {
        request.headers.set('X-XSRF-TOKEN', xsrf);
      }
    }
    return request;
  },
  onResponse({ request, response }) {
    const pathname = new URL(request.url, window.location.origin).pathname;
    const isAuthProbe =
      pathname.endsWith('/api/v1/auth/me') ||
      pathname.endsWith('/api/v1/auth/login') ||
      pathname.endsWith('/api/v1/auth/register');

    if (response.status === HTTP_STATUS.UNAUTHORIZED && !isAuthProbe && sessionLostHandler) {
      sessionLostHandler();
    } else if (response.ok) {
      recordApiActivity();
    }
    return response;
  },
};

const fetchWithTimeout: typeof fetch = async (input, init) => {
  const timeoutSignal = AbortSignal.timeout(API_TIMEOUT_MS);
  const existingSignal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
  const combinedSignal = existingSignal ? AbortSignal.any([existingSignal, timeoutSignal]) : timeoutSignal;

  try {
    return await fetch(input, {
      ...init,
      credentials: 'include',
      signal: combinedSignal,
    });
  } catch (err: unknown) {
    if (existingSignal?.aborted) {
      throw err;
    }
    throw createNetworkError();
  }
};

/** QRY-10: Single typed openapi-fetch client with credentials, CSRF header, timeout, and error mapping. */
export const apiClient = createClient<paths>({
  baseUrl: env.VITE_API_BASE_URL,
  fetch: fetchWithTimeout,
});

apiClient.use(authAndTimeoutMiddleware);

/** QRY-11 & QRY-13: Unwrap an openapi-fetch result or throw a typed ApiError. */
export const unwrap = <T>(result: { data?: T; error?: unknown; response: Response }): T => {
  if (result.error !== undefined || !result.response.ok) {
    const parsed = ApiErrorResponseSchema.safeParse(result.error);
    if (parsed.success) {
      throw new ApiError({
        status: result.response.status,
        code: parsed.data.code,
        message: parsed.data.message,
        ...(parsed.data.details ? { details: parsed.data.details } : {}),
        traceId: parsed.data.traceId,
      });
    }
    throw new ApiError({
      status: result.response.status,
      code: 'INTERNAL_ERROR',
      message: result.response.statusText || 'Request failed.',
    });
  }
  return result.data as T;
};
