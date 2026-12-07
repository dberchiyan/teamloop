import { z } from 'zod';

import { IsoInstantSchema, UuidSchema } from './common.js';
import { MemberSummarySchema } from './member.js';

export const TEAM_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 80,
  DESCRIPTION_MAX: 500,
  MAX_TEAMS: 100,
  MAX_MEMBERS_PER_TEAM: 100,
  MAX_PRODUCT_COUNT: 1_000,
  MAX_VERSION: 1_000_000,
} as const;

export const TeamIdParamSchema = z.object({
  teamId: UuidSchema,
});

export type TeamIdParam = z.infer<typeof TeamIdParamSchema>;

export const TeamMemberParamsSchema = z.object({
  teamId: UuidSchema,
  memberId: UuidSchema,
});

export type TeamMemberParams = z.infer<typeof TeamMemberParamsSchema>;

export const TeamResponseSchema = z
  .object({
    id: UuidSchema,
    name: z.string().max(TEAM_LIMITS.NAME_MAX),
    description: z.string().max(TEAM_LIMITS.DESCRIPTION_MAX),
    members: z.array(MemberSummarySchema).max(TEAM_LIMITS.MAX_MEMBERS_PER_TEAM),
    productCount: z.number().int().min(0).max(TEAM_LIMITS.MAX_PRODUCT_COUNT),
    version: z.number().int().min(0).max(TEAM_LIMITS.MAX_VERSION),
    createdAt: IsoInstantSchema,
    updatedAt: IsoInstantSchema,
  })
  .meta({ id: 'TeamResponse' });

export type TeamResponse = z.infer<typeof TeamResponseSchema>;

export const TeamListResponseSchema = z
  .object({
    items: z.array(TeamResponseSchema).max(TEAM_LIMITS.MAX_TEAMS),
    total: z.number().int().min(0).max(TEAM_LIMITS.MAX_TEAMS),
  })
  .meta({ id: 'TeamListResponse' });

export type TeamListResponse = z.infer<typeof TeamListResponseSchema>;

export const CreateTeamRequestSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(TEAM_LIMITS.NAME_MIN, 'validation.string.min')
      .max(TEAM_LIMITS.NAME_MAX, 'validation.string.max'),
    description: z.string().trim().max(TEAM_LIMITS.DESCRIPTION_MAX, 'validation.string.max').default(''),
    memberIds: z.array(UuidSchema).max(TEAM_LIMITS.MAX_MEMBERS_PER_TEAM, 'validation.array.max').default([]),
  })
  .meta({ id: 'CreateTeamRequest' });

export type CreateTeamRequest = z.infer<typeof CreateTeamRequestSchema>;

export const UpdateTeamRequestSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(TEAM_LIMITS.NAME_MIN, 'validation.string.min')
      .max(TEAM_LIMITS.NAME_MAX, 'validation.string.max')
      .optional(),
    description: z.string().trim().max(TEAM_LIMITS.DESCRIPTION_MAX, 'validation.string.max').optional(),
    version: z.number().int().min(0).max(TEAM_LIMITS.MAX_VERSION),
  })
  .meta({ id: 'UpdateTeamRequest' });

export type UpdateTeamRequest = z.infer<typeof UpdateTeamRequestSchema>;

export const AddTeamMemberRequestSchema = z
  .object({
    memberId: UuidSchema,
  })
  .meta({ id: 'AddTeamMemberRequest' });

export type AddTeamMemberRequest = z.infer<typeof AddTeamMemberRequestSchema>;
