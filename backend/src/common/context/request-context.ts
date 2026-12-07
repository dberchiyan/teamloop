import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

import type { MiddlewareHandler } from 'hono';

import type { AppConfig } from '../config/env.js';
import { getClientIp } from '../http/client-ip.js';

export interface RequestContextData {
  readonly traceId: string;
  readonly ip: string;
  readonly userAgent: string;
  readonly locale: string;
  readonly now: Date;
  readonly signal: AbortSignal;
}

const TRACE_HEADER = 'x-trace-id';
const DEFAULT_LOCALE = 'en';
const MAX_UA_LENGTH = 256;

const requestContextStorage = new AsyncLocalStorage<RequestContextData>();

/** CORE-7: Read the active per-request context from AsyncLocalStorage. */
export const getRequestContext = (): RequestContextData | undefined => requestContextStorage.getStore();

/** PLAT-1 & CORE-26: Bind traceId, IP, UA, frozen instant, and AbortSignal for the lifetime of a request. */
export const createRequestContextMiddleware = (config: AppConfig): MiddlewareHandler => {
  return async (c, next) => {
    const traceId = randomUUID();
    const userAgent = (c.req.header('user-agent') ?? '').slice(0, MAX_UA_LENGTH);
    const context: RequestContextData = {
      traceId,
      ip: getClientIp(c, config.TRUST_PROXY),
      userAgent,
      locale: DEFAULT_LOCALE,
      now: new Date(),
      signal: c.req.raw.signal,
    };

    c.header(TRACE_HEADER, traceId);
    await requestContextStorage.run(context, () => next());
  };
};
