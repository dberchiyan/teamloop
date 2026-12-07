import type { ApiErrorResponse } from '@teamloop/contracts';
import { HTTP_STATUS } from '@teamloop/contracts';
import type { Context, ErrorHandler, NotFoundHandler } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { Logger } from 'pino';

import { getRequestContext } from '../context/request-context.js';
import type { I18nService } from '../i18n/i18n.service.js';
import { ApiException, MalformedRequestException } from './api-exception.js';

const SERVER_ERROR_MIN = 500;

const buildErrorBody = (exception: ApiException, i18n: I18nService, traceId: string): ApiErrorResponse => {
  const message = i18n.t(exception.i18nKey, exception.args);
  if (exception.violations && exception.violations.length > 0) {
    return {
      code: exception.code,
      message,
      details: exception.violations.map((v) => ({
        field: v.field,
        message: i18n.translateRaw(v.key, v.args),
      })),
      traceId,
    };
  }
  if (exception.field) {
    return {
      code: exception.code,
      message,
      details: [{ field: exception.field, message }],
      traceId,
    };
  }
  return { code: exception.code, message, traceId };
};

/** API-30 & OBS-4: Convert all thrown errors into the standard ApiErrorResponse envelope. */
export const createGlobalErrorHandler = (logger: Logger, i18n: I18nService): ErrorHandler => {
  return (err: Error, c: Context) => {
    const traceId = getRequestContext()?.traceId ?? 'unknown';

    if (err instanceof SyntaxError && err.message.includes('JSON')) {
      const malformed = new MalformedRequestException();
      logger.warn({ code: malformed.code }, 'Client error');
      return c.json(buildErrorBody(malformed, i18n, traceId), malformed.status as ContentfulStatusCode);
    }

    if (err instanceof ApiException) {
      if (err.retryAfterSeconds !== undefined) {
        c.header('Retry-After', String(err.retryAfterSeconds));
      }
      if (err.status >= SERVER_ERROR_MIN) {
        logger.error({ err, code: err.code }, 'Server error');
      } else {
        logger.warn({ code: err.code }, 'Client error');
      }
      return c.json(buildErrorBody(err, i18n, traceId), err.status as ContentfulStatusCode);
    }

    logger.error({ err }, 'Unhandled error');
    const body: ApiErrorResponse = {
      code: 'INTERNAL_ERROR',
      message: i18n.t('errors.common.internalError'),
      traceId,
    };
    return c.json(body, HTTP_STATUS.INTERNAL_SERVER_ERROR as ContentfulStatusCode);
  };
};

/** API-30: Standard 404 JSON response for unmatched routes. */
export const createNotFoundHandler = (i18n: I18nService): NotFoundHandler => {
  return (c) => {
    const traceId = getRequestContext()?.traceId ?? 'unknown';
    const body: ApiErrorResponse = {
      code: 'RESOURCE_NOT_FOUND',
      message: i18n.t('errors.common.notFound'),
      traceId,
    };
    return c.json(body, HTTP_STATUS.NOT_FOUND as ContentfulStatusCode);
  };
};
