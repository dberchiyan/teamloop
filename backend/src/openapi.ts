import type { OpenAPIHono } from '@hono/zod-openapi';
import { ERROR_CODES, ERROR_STATUS, type ErrorCode } from '@teamloop/contracts';

import type { RegisteredRoute, RouteCatalog } from './common/http/router.js';

type OpenApiOperation = {
  responses?: Record<string, { description: string; content?: Record<string, unknown> }>;
};

type OpenApiDocument = {
  openapi: string;
  info: { title: string; version: string };
  paths?: Record<string, Record<string, OpenApiOperation>>;
  components?: { schemas?: Record<string, unknown> };
};

const UNSAFE_METHODS = new Set(['post', 'put', 'patch', 'delete']);

/** API-34: Derive standard kit error codes from a route's declaration. */
export const standardErrorsOf = (entry: RegisteredRoute): ErrorCode[] => {
  const { def, fullPath } = entry;
  const codes = new Set<ErrorCode>(def.errors ?? []);

  if (def.request?.body) {
    codes.add('VALIDATION_FAILED');
    codes.add('MALFORMED_REQUEST');
    codes.add('UNSUPPORTED_MEDIA_TYPE');
  }
  if (def.request?.query) {
    codes.add('VALIDATION_FAILED');
  }
  const hasPathParams = /\{\w+\}/.test(fullPath);
  if (hasPathParams) {
    codes.add('INVALID_PARAMETER');
    codes.add('RESOURCE_NOT_FOUND');
  }
  if (def.access !== 'public') {
    codes.add('SESSION_EXPIRED');
    codes.add('UNAUTHORIZED');
    if (UNSAFE_METHODS.has(def.method) || hasPathParams) {
      codes.add('FORBIDDEN');
    }
  }
  if (def.rateLimit) {
    codes.add('RATE_LIMITED');
  }

  return ERROR_CODES.filter((code) => codes.has(code));
};

/** API-15 & API-34: Build OpenAPI 3.1.0 document and merge derived standard errors into every operation. */
export const buildOpenApiDocument = (app: OpenAPIHono, catalog: RouteCatalog): OpenApiDocument => {
  const doc = app.getOpenAPI31Document({
    openapi: '3.1.0',
    info: { title: 'Teamloop API', version: '1.0.0' },
  }) as unknown as OpenApiDocument;

  if (!doc.paths) {
    return doc;
  }

  for (const entry of catalog.list()) {
    const pathItem = doc.paths[entry.fullPath];
    const operation = pathItem?.[entry.def.method];
    if (!operation) {
      continue;
    }
    operation.responses ??= {};

    const byStatus = new Map<number, ErrorCode[]>();
    for (const code of standardErrorsOf(entry)) {
      const status = ERROR_STATUS[code];
      const existing = byStatus.get(status) ?? [];
      existing.push(code);
      byStatus.set(status, existing);
    }

    for (const [status, codes] of byStatus) {
      operation.responses[String(status)] = {
        description: codes.join(' | '),
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ApiErrorResponse' },
          },
        },
      };
    }
  }

  return doc;
};
