import type { OpenAPIHono } from '@hono/zod-openapi';
import type { Logger } from 'pino';

import type { TxHost } from '../../common/db/tx-host.js';
import type { RouteAuthMiddlewares, RouteCatalog } from '../../common/http/router.js';
import type { PasswordHasher } from '../../common/security/password-hasher.js';
import type { AuthService } from '../auth/auth.service.js';
import { MemberRepo } from './member.repo.js';
import { createMemberRoutes } from './member.routes.js';
import { MemberService } from './member.service.js';

export interface MemberModuleDeps {
  readonly txHost: TxHost;
  readonly passwordHasher: PasswordHasher;
  readonly authService: AuthService;
  readonly logger: Logger;
}

export interface MemberModule {
  readonly service: MemberService;
  readonly mountRoutes: (catalog: RouteCatalog, auth: RouteAuthMiddlewares) => OpenAPIHono;
}

/** CORE-16: Explicit constructor DI factory for the member module. */
export const createMemberModule = (deps: MemberModuleDeps): MemberModule => {
  const repo = new MemberRepo(deps.txHost);
  const service = new MemberService(repo, deps.txHost, deps.passwordHasher, deps.authService, deps.logger);
  return {
    service,
    mountRoutes: (catalog, auth) => createMemberRoutes({ memberService: service, catalog, auth }),
  };
};
