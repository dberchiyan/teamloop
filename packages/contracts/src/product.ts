import { z } from 'zod';

import { IsoInstantSchema, UuidSchema } from './common.js';
import { MemberSummarySchema } from './member.js';
import { TEAM_LIMITS } from './team.js';

export const PRODUCT_STATUSES = {
  ACTIVE: 'active',
  PAUSED: 'paused',
  ARCHIVED: 'archived',
} as const;

export type ProductStatus = (typeof PRODUCT_STATUSES)[keyof typeof PRODUCT_STATUSES];

export const PRODUCT_STATUS_VALUES = Object.values(PRODUCT_STATUSES) as [ProductStatus, ...ProductStatus[]];

export const ProductStatusSchema = z.enum(PRODUCT_STATUS_VALUES).meta({ id: 'ProductStatus' });

export const PRODUCT_LIMITS = {
  CODE_MIN: 2,
  CODE_MAX: 8,
  NAME_MIN: 2,
  NAME_MAX: 100,
  DESCRIPTION_MAX: 1000,
  MAX_PRODUCTS: 100,
  MAX_STAT_COUNT: 100_000,
  MAX_VERSION: 1_000_000,
} as const;

export const ProductIdParamSchema = z.object({
  productId: UuidSchema,
});

export type ProductIdParam = z.infer<typeof ProductIdParamSchema>;

export const ProductTaskStatsSchema = z
  .object({
    backlog: z.number().int().min(0).max(PRODUCT_LIMITS.MAX_STAT_COUNT),
    todo: z.number().int().min(0).max(PRODUCT_LIMITS.MAX_STAT_COUNT),
    inProgress: z.number().int().min(0).max(PRODUCT_LIMITS.MAX_STAT_COUNT),
    inReview: z.number().int().min(0).max(PRODUCT_LIMITS.MAX_STAT_COUNT),
    done: z.number().int().min(0).max(PRODUCT_LIMITS.MAX_STAT_COUNT),
    total: z.number().int().min(0).max(PRODUCT_LIMITS.MAX_STAT_COUNT),
  })
  .meta({ id: 'ProductTaskStats' });

export type ProductTaskStats = z.infer<typeof ProductTaskStatsSchema>;

export const ProductResponseSchema = z
  .object({
    id: UuidSchema,
    code: z.string().max(PRODUCT_LIMITS.CODE_MAX),
    name: z.string().max(PRODUCT_LIMITS.NAME_MAX),
    description: z.string().max(PRODUCT_LIMITS.DESCRIPTION_MAX),
    status: ProductStatusSchema,
    teamId: UuidSchema,
    teamName: z.string().max(TEAM_LIMITS.NAME_MAX),
    members: z.array(MemberSummarySchema).max(TEAM_LIMITS.MAX_MEMBERS_PER_TEAM),
    stats: ProductTaskStatsSchema,
    version: z.number().int().min(0).max(PRODUCT_LIMITS.MAX_VERSION),
    createdAt: IsoInstantSchema,
    updatedAt: IsoInstantSchema,
  })
  .meta({ id: 'ProductResponse' });

export type ProductResponse = z.infer<typeof ProductResponseSchema>;

export const ProductListResponseSchema = z
  .object({
    items: z.array(ProductResponseSchema).max(PRODUCT_LIMITS.MAX_PRODUCTS),
    total: z.number().int().min(0).max(PRODUCT_LIMITS.MAX_PRODUCTS),
  })
  .meta({ id: 'ProductListResponse' });

export type ProductListResponse = z.infer<typeof ProductListResponseSchema>;

const PRODUCT_CODE_PATTERN = /^[A-Z][A-Z0-9]{1,7}$/;

export const CreateProductRequestSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .min(PRODUCT_LIMITS.CODE_MIN, 'validation.string.min')
      .max(PRODUCT_LIMITS.CODE_MAX, 'validation.string.max')
      .regex(PRODUCT_CODE_PATTERN, 'validation.product.codeInvalid'),
    name: z
      .string()
      .trim()
      .min(PRODUCT_LIMITS.NAME_MIN, 'validation.string.min')
      .max(PRODUCT_LIMITS.NAME_MAX, 'validation.string.max'),
    description: z.string().trim().max(PRODUCT_LIMITS.DESCRIPTION_MAX, 'validation.string.max').default(''),
    teamId: UuidSchema,
    status: ProductStatusSchema.default(PRODUCT_STATUSES.ACTIVE),
  })
  .meta({ id: 'CreateProductRequest' });

export type CreateProductRequest = z.infer<typeof CreateProductRequestSchema>;

export const UpdateProductRequestSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(PRODUCT_LIMITS.NAME_MIN, 'validation.string.min')
      .max(PRODUCT_LIMITS.NAME_MAX, 'validation.string.max')
      .optional(),
    description: z.string().trim().max(PRODUCT_LIMITS.DESCRIPTION_MAX, 'validation.string.max').optional(),
    status: ProductStatusSchema.optional(),
    teamId: UuidSchema.optional(),
    version: z.number().int().min(0).max(PRODUCT_LIMITS.MAX_VERSION),
  })
  .meta({ id: 'UpdateProductRequest' });

export type UpdateProductRequest = z.infer<typeof UpdateProductRequestSchema>;
