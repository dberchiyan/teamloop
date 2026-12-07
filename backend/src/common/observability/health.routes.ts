import type { OpenAPIHono } from '@hono/zod-openapi';
import { HealthResponseSchema, HTTP_STATUS, ReadyResponseSchema } from '@teamloop/contracts';
import type { Pool } from 'pg';

import { UpstreamUnavailableException } from '../exception/api-exception.js';
import {
  createRouter,
  defineRoute,
  mountRoute,
  respond,
  type RouteAuthMiddlewares,
  type RouteCatalog,
} from '../http/router.js';

const healthRoute = defineRoute({
  method: 'get',
  path: '/health',
  tags: ['System'],
  summary: 'Liveness probe confirming the HTTP server is responsive.',
  operationId: 'getHealth',
  access: 'public',
  status: HTTP_STATUS.OK,
  response: HealthResponseSchema,
});

const readyRoute = defineRoute({
  method: 'get',
  path: '/ready',
  tags: ['System'],
  summary: 'Readiness probe confirming PostgreSQL connectivity.',
  operationId: 'getReady',
  access: 'public',
  status: HTTP_STATUS.OK,
  errors: ['UPSTREAM_UNAVAILABLE'],
  response: ReadyResponseSchema,
});

/** OBS-2: Mount uncached public /health and /ready probes. */
export const createHealthRoutes = (pool: Pool, catalog: RouteCatalog, auth: RouteAuthMiddlewares): OpenAPIHono => {
  const router = createRouter();

  mountRoute(router, '', catalog, auth, healthRoute, (c) => {
    c.header('Cache-Control', 'no-store');
    return respond(c, HealthResponseSchema, { status: 'ok' });
  });

  mountRoute(router, '', catalog, auth, readyRoute, async (c) => {
    c.header('Cache-Control', 'no-store');
    try {
      await pool.query('SELECT 1');
    } catch {
      throw new UpstreamUnavailableException();
    }
    return respond(c, ReadyResponseSchema, { status: 'ready' });
  });

  return router;
};
