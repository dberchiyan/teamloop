import { z } from 'zod';

const MAX_PORT = 65535;
const MIN_BODY_BYTES = 1024;
const MAX_BODY_BYTES_CAP = 10_485_760;
const MAX_POOL_SIZE = 100;

export const envSchema = z
  .object({
    APP_ENV: z.enum(['dev', 'staging', 'production']),
    PORT: z.coerce.number().int().min(1).max(MAX_PORT),
    CORS_ORIGINS: z
      .string()
      .min(1)
      .transform((value) =>
        value
          .split(',')
          .map((item) => item.trim())
          .filter((item) => item.length > 0),
      ),
    TRUST_PROXY: z.stringbool(),
    COOKIE_SECURE: z.stringbool(),
    SESSION_IDLE_TIMEOUT_MINUTES: z.coerce.number().int().positive(),
    SESSION_ABSOLUTE_TIMEOUT_MINUTES: z.coerce.number().int().positive(),
    MAX_BODY_BYTES: z.coerce.number().int().min(MIN_BODY_BYTES).max(MAX_BODY_BYTES_CAP),
    DB_HOST: z.string().min(1),
    DB_PORT: z.coerce.number().int().min(1).max(MAX_PORT),
    DB_USER: z.string().min(1),
    DB_PASSWORD: z.string().min(1),
    DB_NAME: z.string().min(1),
    DB_SSL: z.stringbool(),
    DB_POOL_MAX: z.coerce.number().int().min(1).max(MAX_POOL_SIZE),
    DB_QUERY_LOG: z.stringbool(),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']),
  })
  .refine((env) => env.SESSION_IDLE_TIMEOUT_MINUTES <= env.SESSION_ABSOLUTE_TIMEOUT_MINUTES, {
    error: 'SESSION_IDLE_TIMEOUT_MINUTES exceeds SESSION_ABSOLUTE_TIMEOUT_MINUTES',
    path: ['SESSION_IDLE_TIMEOUT_MINUTES'],
  })
  .refine((env) => env.APP_ENV !== 'production' || env.COOKIE_SECURE, {
    error: 'COOKIE_SECURE must be true in production',
    path: ['COOKIE_SECURE'],
  });

export type AppConfig = z.infer<typeof envSchema>;

/** PLAT-2: Parse and validate all environment variables once at boot. */
export const loadConfig = (): AppConfig => envSchema.parse(process.env);
