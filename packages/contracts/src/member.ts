import { z } from 'zod';

import { AUTH_LIMITS, EmailSchema, PasswordSchema, UserRoleSchema } from './auth.js';
import { IsoInstantSchema, PAGE_LIMITS, UuidSchema } from './common.js';

export const MEMBER_LIMITS = {
  FULL_NAME_MIN: AUTH_LIMITS.FULL_NAME_MIN,
  FULL_NAME_MAX: AUTH_LIMITS.FULL_NAME_MAX,
  SEARCH_MAX: 100,
  MAX_TEAMS_PER_MEMBER: 100,
  MAX_TASK_COUNT: 100_000,
  MAX_VERSION: 1_000_000,
} as const;

export const MemberIdParamSchema = z.object({
  memberId: UuidSchema,
});

export type MemberIdParam = z.infer<typeof MemberIdParamSchema>;

export const MemberSummarySchema = z
  .object({
    id: UuidSchema,
    fullName: z.string().max(MEMBER_LIMITS.FULL_NAME_MAX),
    email: z.string().max(AUTH_LIMITS.EMAIL_MAX),
    role: UserRoleSchema,
    isActive: z.boolean(),
  })
  .meta({ id: 'MemberSummary' });

export type MemberSummary = z.infer<typeof MemberSummarySchema>;

export const MemberResponseSchema = z
  .object({
    id: UuidSchema,
    email: z.string().max(AUTH_LIMITS.EMAIL_MAX),
    fullName: z.string().max(MEMBER_LIMITS.FULL_NAME_MAX),
    role: UserRoleSchema,
    isActive: z.boolean(),
    assignedTaskCount: z.number().int().min(0).max(MEMBER_LIMITS.MAX_TASK_COUNT),
    completedTaskCount: z.number().int().min(0).max(MEMBER_LIMITS.MAX_TASK_COUNT),
    teamIds: z.array(UuidSchema).max(MEMBER_LIMITS.MAX_TEAMS_PER_MEMBER),
    version: z.number().int().min(0).max(MEMBER_LIMITS.MAX_VERSION),
    createdAt: IsoInstantSchema,
    updatedAt: IsoInstantSchema,
  })
  .meta({ id: 'MemberResponse' });

export type MemberResponse = z.infer<typeof MemberResponseSchema>;

export const MemberListQuerySchema = z.object({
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
    .default(PAGE_LIMITS.MAX_SIZE),
  role: UserRoleSchema.optional(),
  search: z.string().trim().max(MEMBER_LIMITS.SEARCH_MAX, 'validation.string.max').optional(),
});

export type MemberListQuery = z.infer<typeof MemberListQuerySchema>;

export const MemberListResponseSchema = z
  .object({
    items: z.array(MemberResponseSchema).max(PAGE_LIMITS.MAX_SIZE),
    total: z.number().int().min(0).max(MEMBER_LIMITS.MAX_TASK_COUNT),
  })
  .meta({ id: 'MemberListResponse' });

export type MemberListResponse = z.infer<typeof MemberListResponseSchema>;

export const CreateMemberRequestSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(MEMBER_LIMITS.FULL_NAME_MIN, 'validation.string.min')
      .max(MEMBER_LIMITS.FULL_NAME_MAX, 'validation.string.max'),
    email: EmailSchema,
    password: PasswordSchema,
    role: UserRoleSchema,
  })
  .meta({ id: 'CreateMemberRequest' });

export type CreateMemberRequest = z.infer<typeof CreateMemberRequestSchema>;

export const UpdateMemberRequestSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(MEMBER_LIMITS.FULL_NAME_MIN, 'validation.string.min')
      .max(MEMBER_LIMITS.FULL_NAME_MAX, 'validation.string.max')
      .optional(),
    role: UserRoleSchema.optional(),
    isActive: z.boolean().optional(),
    version: z.number().int().min(0).max(MEMBER_LIMITS.MAX_VERSION),
  })
  .meta({ id: 'UpdateMemberRequest' });

export type UpdateMemberRequest = z.infer<typeof UpdateMemberRequestSchema>;
