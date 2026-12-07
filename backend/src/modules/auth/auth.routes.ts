import type { OpenAPIHono } from '@hono/zod-openapi';
import { AuthUserSchema, HTTP_STATUS, LoginRequestSchema, RegisterRequestSchema } from '@teamloop/contracts';

import type { AppConfig } from '../../common/config/env.js';
import {
  createRouter,
  defineRoute,
  mountRoute,
  respond,
  type RouteAuthMiddlewares,
  type RouteCatalog,
} from '../../common/http/router.js';
import { can } from '../../common/security/policies.js';
import { getPrincipal } from '../../common/security/principal.js';
import { RateLimitName } from '../../common/security/rate-limit.service.js';
import type { SessionCookies } from '../../common/security/session-cookies.js';
import type { AuthService } from './auth.service.js';

export interface AuthRoutesDeps {
  readonly authService: AuthService;
  readonly cookies: SessionCookies;
  readonly config: AppConfig;
  readonly catalog: RouteCatalog;
  readonly auth: RouteAuthMiddlewares;
}

const registerRoute = defineRoute({
  method: 'post',
  path: '/register',
  tags: ['Auth'],
  summary: 'Register a new workspace and initial project manager account.',
  operationId: 'registerWorkspace',
  access: 'public',
  status: HTTP_STATUS.CREATED,
  rateLimit: RateLimitName.REGISTER,
  errors: ['CONFLICT'],
  request: { body: RegisterRequestSchema },
  response: AuthUserSchema,
});

const loginRoute = defineRoute({
  method: 'post',
  path: '/login',
  tags: ['Auth'],
  summary: 'Sign in with email and password and establish a session cookie.',
  operationId: 'loginUser',
  access: 'public',
  status: HTTP_STATUS.OK,
  rateLimit: RateLimitName.LOGIN,
  errors: ['UNAUTHORIZED', 'FORBIDDEN'],
  request: { body: LoginRequestSchema },
  response: AuthUserSchema,
});

const logoutRoute = defineRoute({
  method: 'post',
  path: '/logout',
  tags: ['Auth'],
  summary: 'Revoke the active session and clear session cookies.',
  operationId: 'logoutUser',
  access: can.viewSelf,
  status: HTTP_STATUS.NO_CONTENT,
});

const meRoute = defineRoute({
  method: 'get',
  path: '/me',
  tags: ['Auth'],
  summary: 'Return the currently authenticated workspace user and session timeout.',
  operationId: 'getCurrentUser',
  access: can.viewSelf,
  status: HTTP_STATUS.OK,
  response: AuthUserSchema,
});

/** CORE-20 & API-8: HTTP routes for registration, login, logout, and active user lookup. */
export const createAuthRoutes = (deps: AuthRoutesDeps): OpenAPIHono => {
  const router = createRouter();
  const basePath = '/api/v1/auth';

  mountRoute(router, basePath, deps.catalog, deps.auth, registerRoute, async (c) => {
    const req = RegisterRequestSchema.parse(await c.req.json());
    const result = await deps.authService.register({
      workspaceName: req.workspaceName,
      fullName: req.fullName,
      email: req.email,
      password: req.password,
    });
    deps.cookies.setSession(c, result.sessionToken, result.csrfToken);
    c.header('Cache-Control', 'no-store');
    return respond(
      c,
      AuthUserSchema,
      {
        id: result.user.id,
        tenantId: result.user.tenantId,
        tenantName: result.user.tenantName,
        email: result.user.email,
        fullName: result.user.fullName,
        role: result.user.role,
        idleTimeoutMinutes: result.idleTimeoutMinutes,
      },
      HTTP_STATUS.CREATED,
    );
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, loginRoute, async (c) => {
    const req = LoginRequestSchema.parse(await c.req.json());
    const result = await deps.authService.login({
      email: req.email,
      password: req.password,
    });
    deps.cookies.setSession(c, result.sessionToken, result.csrfToken);
    c.header('Cache-Control', 'no-store');
    return respond(c, AuthUserSchema, {
      id: result.user.id,
      tenantId: result.user.tenantId,
      tenantName: result.user.tenantName,
      email: result.user.email,
      fullName: result.user.fullName,
      role: result.user.role,
      idleTimeoutMinutes: result.idleTimeoutMinutes,
    });
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, logoutRoute, async (c) => {
    const principal = getPrincipal(c);
    await deps.authService.logout(principal.tenantId, principal.sessionId);
    deps.cookies.clear(c);
    c.header('Cache-Control', 'no-store');
    return c.body(null, HTTP_STATUS.NO_CONTENT);
  });

  mountRoute(router, basePath, deps.catalog, deps.auth, meRoute, (c) => {
    const principal = getPrincipal(c);
    c.header('Cache-Control', 'no-store');
    return respond(c, AuthUserSchema, {
      id: principal.userId,
      tenantId: principal.tenantId,
      tenantName: principal.tenantName,
      email: principal.email,
      fullName: principal.fullName,
      role: principal.role,
      idleTimeoutMinutes: deps.config.SESSION_IDLE_TIMEOUT_MINUTES,
    });
  });

  return router;
};
