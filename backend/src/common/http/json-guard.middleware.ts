import type { MiddlewareHandler } from 'hono';

import { UnsupportedMediaTypeException } from '../exception/api-exception.js';

const METHODS_WITH_BODY = new Set(['POST', 'PUT', 'PATCH']);

/** API-7: Enforce application/json Content-Type on mutating requests carrying a body. */
export const jsonGuardMiddleware: MiddlewareHandler = async (c, next) => {
  if (!METHODS_WITH_BODY.has(c.req.method.toUpperCase())) {
    await next();
    return;
  }

  const contentLength = c.req.header('content-length');
  const contentType = c.req.header('content-type') ?? '';
  const hasBody = contentLength !== undefined && contentLength !== '0';

  if (hasBody && !contentType.toLowerCase().includes('application/json')) {
    throw new UnsupportedMediaTypeException();
  }
  await next();
};
