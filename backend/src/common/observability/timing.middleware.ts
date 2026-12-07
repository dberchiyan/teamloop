import type { MiddlewareHandler } from 'hono';
import { routePath } from 'hono/route';
import type { Logger } from 'pino';

const SLOW_REQUEST_MS = 1_000;

/** OBS-1: Log matched route pattern, status, and request duration; warn on slow requests. */
export const createTimingMiddleware = (logger: Logger): MiddlewareHandler => {
  const log = logger.child({ context: 'HttpTiming' });
  return async (c, next) => {
    const startedAt = performance.now();
    await next();
    const durationMs = Math.round(performance.now() - startedAt);
    const meta = {
      method: c.req.method,
      route: routePath(c),
      status: c.res.status,
      durationMs,
    };
    if (durationMs > SLOW_REQUEST_MS) {
      log.warn(meta, 'Slow request');
      return;
    }
    log.info(meta, 'Request completed');
  };
};
