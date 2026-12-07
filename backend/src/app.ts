import { swaggerUI } from '@hono/swagger-ui';
import type { OpenAPIHono } from '@hono/zod-openapi';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import type { Pool } from 'pg';
import type { Logger } from 'pino';

import type { AppConfig } from './common/config/env.js';
import { createRequestContextMiddleware } from './common/context/request-context.js';
import { JobLock } from './common/db/job-lock.js';
import { createDrizzleDb, createPgPool } from './common/db/pool.js';
import { TxHost } from './common/db/tx-host.js';
import { createGlobalErrorHandler, createNotFoundHandler } from './common/exception/error-handler.js';
import { jsonGuardMiddleware } from './common/http/json-guard.middleware.js';
import { createRouter, type RouteAuthMiddlewares, RouteCatalog } from './common/http/router.js';
import { I18nService } from './common/i18n/i18n.service.js';
import { Scheduler } from './common/jobs/scheduler.js';
import { createHealthRoutes } from './common/observability/health.routes.js';
import { createLogger } from './common/observability/logger.js';
import { createTimingMiddleware } from './common/observability/timing.middleware.js';
import { createCsrfMiddleware, createSessionMiddleware } from './common/security/auth.middleware.js';
import { PasswordHasher } from './common/security/password-hasher.js';
import { PermissionService } from './common/security/permission.service.js';
import { RateLimitService } from './common/security/rate-limit.service.js';
import { SessionCookies } from './common/security/session-cookies.js';
import { Clock } from './common/time/clock.js';
import { createAuthModule } from './modules/auth/auth.module.js';
import { createMemberModule } from './modules/member/member.module.js';
import { createProductModule } from './modules/product/product.module.js';
import { createTaskModule } from './modules/task/task.module.js';
import { createTeamModule } from './modules/team/team.module.js';
import { buildOpenApiDocument } from './openapi.js';

export interface AppInstance {
  readonly app: OpenAPIHono;
  readonly catalog: RouteCatalog;
  readonly pool: Pool;
  readonly logger: Logger;
  readonly scheduler: Scheduler;
}

const HOURLY_CRON = '0 * * * *';

/** PLAT-1 & CORE-32: Wire middleware, modules, startup audits, and housekeeping crons. */
export const createApp = (config: AppConfig): AppInstance => {
  const logger = createLogger(config);
  const pool = createPgPool(config);
  const db = createDrizzleDb(pool, config, logger);
  const txHost = new TxHost(db);
  const i18n = new I18nService();
  const passwordHasher = new PasswordHasher();
  const cookies = new SessionCookies(config);
  const rateLimits = new RateLimitService(pool, logger);
  const permissions = new PermissionService(txHost);
  const catalog = new RouteCatalog();

  const authModule = createAuthModule({ txHost, passwordHasher, rateLimits, cookies, config, logger });
  const memberModule = createMemberModule({
    txHost,
    passwordHasher,
    authService: authModule.service,
    logger,
  });
  const teamModule = createTeamModule({ txHost, logger });
  const productModule = createProductModule({ txHost, logger });
  const taskModule = createTaskModule({ txHost, logger });

  const authMiddlewares: RouteAuthMiddlewares = {
    session: createSessionMiddleware(authModule.service, cookies),
    csrf: createCsrfMiddleware(cookies),
    permissions,
  };

  const app = createRouter();

  // PLAT-1: Strict middleware ordering.
  app.use('*', bodyLimit({ maxSize: config.MAX_BODY_BYTES }));
  app.use(
    '*',
    secureHeaders(
      config.APP_ENV === 'production' ? { strictTransportSecurity: 'max-age=31536000; includeSubDomains' } : {},
    ),
  );
  app.use(
    '*',
    cors({
      origin: (origin) => (config.CORS_ORIGINS.includes(origin) ? origin : ''),
      credentials: true,
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'X-XSRF-TOKEN', 'Accept-Language'],
    }),
  );
  app.use('*', createRequestContextMiddleware(config));
  app.use('*', createTimingMiddleware(logger));
  app.use('*', jsonGuardMiddleware);

  app.route('', createHealthRoutes(pool, catalog, authMiddlewares));
  app.route('/api/v1/auth', authModule.mountRoutes(catalog, authMiddlewares));
  app.route('/api/v1/members', memberModule.mountRoutes(catalog, authMiddlewares));
  app.route('/api/v1/teams', teamModule.mountRoutes(catalog, authMiddlewares));
  app.route('/api/v1/products', productModule.mountRoutes(catalog, authMiddlewares));
  app.route('/api/v1/products', taskModule.mountRoutes(catalog, authMiddlewares));

  if (config.APP_ENV === 'dev') {
    app.get('/openapi.json', (c) => c.json(buildOpenApiDocument(app, catalog)));
    app.get('/docs', swaggerUI({ url: '/openapi.json' }));
  }

  app.onError(createGlobalErrorHandler(logger, i18n));
  app.notFound(createNotFoundHandler(i18n));

  // PLAT-6: Crash immediately on invalid route declarations or missing policy params.
  catalog.audit(app);

  // DATA-44: Locked hourly cleanup crons for unbounded operational tables.
  const jobLock = new JobLock(pool);
  const scheduler = new Scheduler(jobLock, logger);
  scheduler.schedule('session-cleanup', HOURLY_CRON, () => authModule.service.cleanupExpiredSessions());
  scheduler.schedule('rate-limit-cleanup', HOURLY_CRON, () => rateLimits.cleanupExpired(Clock.now().getTime()));

  return { app, catalog, pool, logger, scheduler };
};
