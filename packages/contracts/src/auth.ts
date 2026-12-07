import { z } from 'zod';

import { UuidSchema } from './common.js';

export const USER_ROLES = {
  PROJECT_MANAGER: 'project_manager',
  DEVELOPER: 'developer',
  QA: 'qa',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const USER_ROLE_VALUES = Object.values(USER_ROLES) as [UserRole, ...UserRole[]];

export const UserRoleSchema = z.enum(USER_ROLE_VALUES).meta({ id: 'UserRole' });

export const AUTH_LIMITS = {
  EMAIL_MAX: 254,
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 128,
  FULL_NAME_MIN: 2,
  FULL_NAME_MAX: 120,
  TENANT_NAME_MIN: 2,
  TENANT_NAME_MAX: 120,
  IDLE_TIMEOUT_MIN: 1,
  IDLE_TIMEOUT_MAX: 10_080,
} as const;

export const EmailSchema = z
  .email('validation.email.invalid')
  .trim()
  .toLowerCase()
  .max(AUTH_LIMITS.EMAIL_MAX, 'validation.string.max');

export const PasswordSchema = z
  .string()
  .min(AUTH_LIMITS.PASSWORD_MIN, 'validation.password.min')
  .max(AUTH_LIMITS.PASSWORD_MAX, 'validation.password.max');

export const RegisterRequestSchema = z
  .object({
    workspaceName: z
      .string()
      .trim()
      .min(AUTH_LIMITS.TENANT_NAME_MIN, 'validation.string.min')
      .max(AUTH_LIMITS.TENANT_NAME_MAX, 'validation.string.max'),
    fullName: z
      .string()
      .trim()
      .min(AUTH_LIMITS.FULL_NAME_MIN, 'validation.string.min')
      .max(AUTH_LIMITS.FULL_NAME_MAX, 'validation.string.max'),
    email: EmailSchema,
    password: PasswordSchema,
  })
  .meta({ id: 'RegisterRequest' });

export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

export const LoginRequestSchema = z
  .object({
    email: EmailSchema,
    password: z.string().min(1, 'validation.required').max(AUTH_LIMITS.PASSWORD_MAX, 'validation.password.max'),
  })
  .meta({ id: 'LoginRequest' });

export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const AuthUserSchema = z
  .object({
    id: UuidSchema,
    tenantId: UuidSchema,
    tenantName: z.string().max(AUTH_LIMITS.TENANT_NAME_MAX),
    email: z.string().max(AUTH_LIMITS.EMAIL_MAX),
    fullName: z.string().max(AUTH_LIMITS.FULL_NAME_MAX),
    role: UserRoleSchema,
    idleTimeoutMinutes: z.number().int().min(AUTH_LIMITS.IDLE_TIMEOUT_MIN).max(AUTH_LIMITS.IDLE_TIMEOUT_MAX),
  })
  .meta({ id: 'AuthUser' });

export type AuthUser = z.infer<typeof AuthUserSchema>;
