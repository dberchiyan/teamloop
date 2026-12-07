import type { OpenAPIHono } from '@hono/zod-openapi';
import type { Logger } from 'pino';

import type { AppConfig } from '../../common/config/env.js';
import type { TxHost } from '../../common/db/tx-host.js';
import type { RouteAuthMiddlewares, RouteCatalog } from '../../common/http/router.js';
import type { PasswordHasher } from '../../common/security/password-hasher.js';
import type { RateLimitService } from '../../common/security/rate-limit.service.js';
import type { SessionCookies } from '../../common/security/session-cookies.js';
import { AuthRepo } from './auth.repo.js';
import { createAuthRoutes } from './auth.routes.js';
import { AuthService } from './auth.service.js';

export interface AuthModuleDeps {
  readonly txHost: TxHost;
  readonly passwordHasher: PasswordHasher;
  readonly rateLimits: RateLimitService;
  readonly cookies: SessionCookies;
  readonly config: AppConfig;
  readonly logger: Logger;
}

export interface AuthModule {
  readonly service: AuthService;
  readonly mountRoutes: (catalog: RouteCatalog, auth: RouteAuthMiddlewares) => OpenAPIHono;
}

/** CORE-16: Explicit constructor DI factory for the auth module. */
export const createAuthModule = (deps: AuthModuleDeps): AuthModule => {
  const repo = new AuthRepo(deps.txHost);
  const service = new AuthService(repo, deps.txHost, deps.passwordHasher, deps.rateLimits, deps.config, deps.logger);
  return {
    service,
    mountRoutes: (catalog, auth) =>
      createAuthRoutes({
        authService: service,
        cookies: deps.cookies,
        config: deps.config,
        catalog,
        auth,
      }),
  };
};
