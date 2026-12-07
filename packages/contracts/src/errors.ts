import { z } from 'zod';

import { HTTP_STATUS, type HttpStatus } from './common.js';

export const ERROR_STATUS = {
  VALIDATION_FAILED: HTTP_STATUS.BAD_REQUEST,
  MALFORMED_REQUEST: HTTP_STATUS.BAD_REQUEST,
  INVALID_PARAMETER: HTTP_STATUS.BAD_REQUEST,
  UNAUTHORIZED: HTTP_STATUS.UNAUTHORIZED,
  SESSION_EXPIRED: HTTP_STATUS.UNAUTHORIZED,
  FORBIDDEN: HTTP_STATUS.FORBIDDEN,
  RESOURCE_NOT_FOUND: HTTP_STATUS.NOT_FOUND,
  CONFLICT: HTTP_STATUS.CONFLICT,
  CONCURRENT_MODIFICATION: HTTP_STATUS.CONFLICT,
  UNSUPPORTED_MEDIA_TYPE: HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE,
  BUSINESS_RULE_VIOLATED: HTTP_STATUS.UNPROCESSABLE_ENTITY,
  RATE_LIMITED: HTTP_STATUS.TOO_MANY_REQUESTS,
  UPSTREAM_UNAVAILABLE: HTTP_STATUS.SERVICE_UNAVAILABLE,
  INTERNAL_ERROR: HTTP_STATUS.INTERNAL_SERVER_ERROR,
} as const satisfies Record<string, HttpStatus>;

export type ErrorCode = keyof typeof ERROR_STATUS;

export const ERROR_CODES = Object.keys(ERROR_STATUS) as [ErrorCode, ...ErrorCode[]];

export const ErrorCodeSchema = z.enum(ERROR_CODES).meta({ id: 'ErrorCode' });

const DETAIL_FIELD_MAX = 120;
const DETAIL_MESSAGE_MAX = 500;
const DETAILS_MAX = 100;
const TRACE_ID_MAX = 128;

export const ApiErrorDetailSchema = z
  .object({
    field: z.string().max(DETAIL_FIELD_MAX),
    message: z.string().max(DETAIL_MESSAGE_MAX),
  })
  .meta({ id: 'ApiErrorDetail' });

export type ApiErrorDetail = z.infer<typeof ApiErrorDetailSchema>;

export const ApiErrorResponseSchema = z
  .object({
    code: ErrorCodeSchema,
    message: z.string().max(DETAIL_MESSAGE_MAX),
    details: z.array(ApiErrorDetailSchema).max(DETAILS_MAX).optional(),
    traceId: z.string().max(TRACE_ID_MAX),
  })
  .meta({ id: 'ApiErrorResponse' });

export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;
