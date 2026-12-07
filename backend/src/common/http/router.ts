import { createRoute, OpenAPIHono, type RouteConfig } from '@hono/zod-openapi';
import { ApiErrorResponseSchema, type ErrorCode, HTTP_STATUS, type HttpStatus, UuidSchema } from '@teamloop/contracts';
import type { Context, MiddlewareHandler } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { z } from 'zod';

import {
  type FieldViolation,
  ForbiddenException,
  InvalidParameterException,
  UnauthorizedException,
  ValidationException,
} from '../exception/api-exception.js';
import type { PermissionService } from '../security/permission.service.js';
import type { Policy } from '../security/policy.js';
import { getOptionalPrincipal } from '../security/principal.js';
import type { RateLimitName } from '../security/rate-limit.service.js';

export type HttpMethod = 'get' | 'post' | 'put' | 'patch' | 'delete';

export interface RouteDefinition<
  TBody extends z.ZodType | undefined = z.ZodType | undefined,
  TQuery extends z.ZodObject | undefined = z.ZodObject | undefined,
  TParams extends z.ZodObject | undefined = z.ZodObject | undefined,
  TResponse extends z.ZodType | undefined = z.ZodType | undefined,
> {
  readonly method: HttpMethod;
  readonly path: string;
  readonly tags: readonly string[];
  readonly summary: string;
  readonly operationId: string;
  readonly access: 'public' | Policy;
  readonly status?: HttpStatus;
  readonly rateLimit?: RateLimitName;
  readonly errors?: readonly ErrorCode[];
  readonly request?: {
    readonly body?: TBody;
    readonly query?: TQuery;
    readonly params?: TParams;
  };
  readonly response?: TResponse;
}

export interface RegisteredRoute {
  readonly fullPath: string;
  readonly def: RouteDefinition;
}

/** API-1 & PLAT-6: Registry of every route declared through defineRoute for startup audit & OpenAPI derivation. */
export class RouteCatalog {
  private readonly entries: RegisteredRoute[] = [];

  public register(basePath: string, def: RouteDefinition): void {
    const normalizedBase = basePath.replace(/\/$/, '');
    const normalizedPath = def.path === '/' ? '' : def.path;
    const fullPath = `${normalizedBase}${normalizedPath}` || '/';
    this.entries.push({ fullPath, def });
  }

  public list(): readonly RegisteredRoute[] {
    return this.entries;
  }

  public audit(app: OpenAPIHono): void {
    const operationIds = new Set<string>();
    const declaredKeys = new Set<string>();

    for (const entry of this.entries) {
      const { def, fullPath } = entry;
      if (!def.operationId.trim()) {
        throw new Error(`Route ${def.method.toUpperCase()} ${fullPath} is missing operationId.`);
      }
      if (operationIds.has(def.operationId)) {
        throw new Error(`Duplicate operationId detected: ${def.operationId}`);
      }
      operationIds.add(def.operationId);

      // SEC-3: Every path parameter must be declared in the route policy.
      const pathParams = [...fullPath.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '');
      if (def.access !== 'public') {
        for (const param of pathParams) {
          if (!def.access.params.includes(param)) {
            throw new Error(`Route ${def.operationId} has path param "${param}" missing from its policy.`);
          }
        }
      }

      const honoPath = fullPath.replace(/\{(\w+)\}/g, ':$1');
      declaredKeys.add(`${def.method.toUpperCase()} ${honoPath}`);
    }

    // API-1: Ensure no raw app.get/post route bypassed defineRoute/mountRoute (excluding docs/openapi endpoints).
    const exemptPaths = new Set(['/openapi.json', '/docs']);
    for (const route of app.routes) {
      if (route.method === 'ALL' || exemptPaths.has(route.path)) {
        continue;
      }
      const key = `${route.method} ${route.path}`;
      if (!declaredKeys.has(key)) {
        throw new Error(`Unregistered raw Hono route detected: ${key}`);
      }
    }
  }
}

export interface RouteAuthMiddlewares {
  readonly session: MiddlewareHandler;
  readonly csrf: MiddlewareHandler;
  readonly permissions: PermissionService;
}

const UNSAFE_METHODS = new Set<HttpMethod>(['post', 'put', 'patch', 'delete']);

/** Create an OpenAPIHono sub-router with unified Zod validation error conversion. */
export const createRouter = (): OpenAPIHono =>
  new OpenAPIHono({
    defaultHook: (result) => {
      if (result.success) {
        return;
      }
      const violations: FieldViolation[] = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        key: issue.message,
      }));
      if (result.target === 'param') {
        throw new InvalidParameterException(violations);
      }
      throw new ValidationException(violations);
    },
  });

/** Declare a typed API route contract. */
export const defineRoute = <
  TBody extends z.ZodType | undefined = undefined,
  TQuery extends z.ZodObject | undefined = undefined,
  TParams extends z.ZodObject | undefined = undefined,
  TResponse extends z.ZodType | undefined = undefined,
>(
  def: RouteDefinition<TBody, TQuery, TParams, TResponse>,
): RouteDefinition<TBody, TQuery, TParams, TResponse> => def;

const buildAuthorizationMiddleware = (routePolicy: Policy, permissions: PermissionService): MiddlewareHandler => {
  return async (c, next) => {
    const principal = getOptionalPrincipal(c);
    if (!principal) {
      throw new UnauthorizedException();
    }
    const args: Record<string, string> = {};
    for (const paramName of routePolicy.params) {
      const value = c.req.param(paramName);
      if (!value || !UuidSchema.safeParse(value).success) {
        throw new InvalidParameterException([{ field: paramName, key: 'validation.uuid.invalid' }]);
      }
      args[paramName] = value;
    }
    const allowed = await routePolicy.check(principal, args, permissions);
    if (!allowed) {
      throw new ForbiddenException();
    }
    await next();
  };
};

const toOpenApiRouteConfig = (def: RouteDefinition, middlewares: MiddlewareHandler[]): RouteConfig => {
  const successStatus = def.status ?? (def.response ? HTTP_STATUS.OK : HTTP_STATUS.NO_CONTENT);
  const responses: RouteConfig['responses'] = {
    [String(successStatus)]: def.response
      ? {
          description: def.summary,
          content: { 'application/json': { schema: def.response } },
        }
      : { description: def.summary },
  };
  if (def.errors && def.errors.length > 0) {
    responses[String(HTTP_STATUS.BAD_REQUEST)] = {
      description: 'Error response',
      content: { 'application/json': { schema: ApiErrorResponseSchema } },
    };
  }

  return createRoute({
    method: def.method,
    path: def.path,
    tags: [...def.tags],
    summary: def.summary,
    operationId: def.operationId,
    middleware: middlewares,
    request: {
      ...(def.request?.params ? { params: def.request.params } : {}),
      ...(def.request?.query ? { query: def.request.query } : {}),
      ...(def.request?.body
        ? { body: { required: true, content: { 'application/json': { schema: def.request.body } } } }
        : {}),
    },
    responses,
  });
};

/** API-1..2: Mount a defined route onto an OpenAPIHono router with automatic auth/CSRF middleware and catalog registration. */
export const mountRoute = <
  TBody extends z.ZodType | undefined,
  TQuery extends z.ZodObject | undefined,
  TParams extends z.ZodObject | undefined,
  TResponse extends z.ZodType | undefined,
>(
  app: OpenAPIHono,
  basePath: string,
  catalog: RouteCatalog,
  auth: RouteAuthMiddlewares,
  def: RouteDefinition<TBody, TQuery, TParams, TResponse>,
  handler: (c: Context) => Promise<Response> | Response,
): void => {
  catalog.register(basePath, def);
  const middlewares: MiddlewareHandler[] = [];
  if (def.access !== 'public') {
    middlewares.push(auth.session);
    if (UNSAFE_METHODS.has(def.method)) {
      middlewares.push(auth.csrf);
    }
    middlewares.push(buildAuthorizationMiddleware(def.access, auth.permissions));
  }
  const openApiConfig = toOpenApiRouteConfig(def, middlewares);
  app.openapi(openApiConfig, handler as never);
};

/** API-13: Validate outgoing JSON payload against its Zod response schema before serializing. */
export const respond = <TSchema extends z.ZodType>(
  c: Context,
  schema: TSchema,
  data: z.input<TSchema>,
  status: HttpStatus = HTTP_STATUS.OK,
): Response => {
  const parsed = schema.parse(data);
  return c.json(parsed, status as ContentfulStatusCode);
};
