import { z } from 'zod';

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNSUPPORTED_MEDIA_TYPE: 415,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

export type HttpStatus = (typeof HTTP_STATUS)[keyof typeof HTTP_STATUS];

export const PAGE_LIMITS = {
  MIN_PAGE: 1,
  MAX_PAGE: 10_000,
  DEFAULT_SIZE: 20,
  MIN_SIZE: 1,
  MAX_SIZE: 100,
} as const;

export const UuidSchema = z.uuid('validation.uuid.invalid');

export const IsoInstantSchema = z.iso.datetime({ error: 'validation.instant.invalid' });

export const UtcDaySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'validation.date.invalid');

export const HealthResponseSchema = z
  .object({
    status: z.literal('ok'),
  })
  .meta({ id: 'HealthResponse' });

export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const ReadyResponseSchema = z
  .object({
    status: z.literal('ready'),
  })
  .meta({ id: 'ReadyResponse' });

export type ReadyResponse = z.infer<typeof ReadyResponseSchema>;

export const createUuidParamSchema = <K extends string>(key: K): z.ZodObject<Record<K, typeof UuidSchema>> =>
  z.object({ [key]: UuidSchema } as Record<K, typeof UuidSchema>);

export const PageableQuerySchema = z.object({
  page: z.coerce
    .number()
    .int('validation.number.integer')
    .min(PAGE_LIMITS.MIN_PAGE, 'validation.number.min')
    .max(PAGE_LIMITS.MAX_PAGE, 'validation.number.max')
    .default(PAGE_LIMITS.MIN_PAGE),
  size: z.coerce
    .number()
    .int('validation.number.integer')
    .min(PAGE_LIMITS.MIN_SIZE, 'validation.number.min')
    .max(PAGE_LIMITS.MAX_SIZE, 'validation.number.max')
    .default(PAGE_LIMITS.DEFAULT_SIZE),
});

export type PageableQuery = z.infer<typeof PageableQuerySchema>;
