import { z } from 'zod';

import { UserRoleSchema } from './auth.js';
import { IsoInstantSchema, UtcDaySchema, UuidSchema } from './common.js';
import { MEMBER_LIMITS } from './member.js';
import { PRODUCT_LIMITS } from './product.js';

export const TASK_STATUSES = {
  BACKLOG: 'backlog',
  TODO: 'todo',
  IN_PROGRESS: 'in_progress',
  IN_REVIEW: 'in_review',
  DONE: 'done',
} as const;

export type TaskStatus = (typeof TASK_STATUSES)[keyof typeof TASK_STATUSES];

export const TASK_STATUS_VALUES = Object.values(TASK_STATUSES) as [TaskStatus, ...TaskStatus[]];

export const TaskStatusSchema = z.enum(TASK_STATUS_VALUES).meta({ id: 'TaskStatus' });

export const TASK_PRIORITIES = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent',
} as const;

export type TaskPriority = (typeof TASK_PRIORITIES)[keyof typeof TASK_PRIORITIES];

export const TASK_PRIORITY_VALUES = Object.values(TASK_PRIORITIES) as [TaskPriority, ...TaskPriority[]];

export const TaskPrioritySchema = z.enum(TASK_PRIORITY_VALUES).meta({ id: 'TaskPriority' });

export const TASK_LIMITS = {
  TITLE_MIN: 2,
  TITLE_MAX: 180,
  DESCRIPTION_MAX: 4_000,
  SEARCH_MAX: 100,
  MAX_BOARD_TASKS: 500,
  MAX_TASK_NUMBER: 1_000_000,
  MAX_POSITION: 1_000_000,
  MAX_VERSION: 1_000_000,
  KEY_MAX: 24,
} as const;

export const ProductTaskParamsSchema = z.object({
  productId: UuidSchema,
  taskId: UuidSchema,
});

export type ProductTaskParams = z.infer<typeof ProductTaskParamsSchema>;

export const TaskAssigneeSchema = z
  .object({
    id: UuidSchema,
    fullName: z.string().max(MEMBER_LIMITS.FULL_NAME_MAX),
    role: UserRoleSchema,
  })
  .meta({ id: 'TaskAssignee' });

export type TaskAssignee = z.infer<typeof TaskAssigneeSchema>;

export const TaskResponseSchema = z
  .object({
    id: UuidSchema,
    productId: UuidSchema,
    productCode: z.string().max(PRODUCT_LIMITS.CODE_MAX),
    productName: z.string().max(PRODUCT_LIMITS.NAME_MAX),
    number: z.number().int().min(1).max(TASK_LIMITS.MAX_TASK_NUMBER),
    key: z.string().max(TASK_LIMITS.KEY_MAX),
    title: z.string().max(TASK_LIMITS.TITLE_MAX),
    description: z.string().max(TASK_LIMITS.DESCRIPTION_MAX),
    status: TaskStatusSchema,
    priority: TaskPrioritySchema,
    position: z.number().int().min(0).max(TASK_LIMITS.MAX_POSITION),
    assignee: TaskAssigneeSchema.nullable(),
    dueOn: UtcDaySchema.nullable(),
    createdBy: UuidSchema.nullable(),
    version: z.number().int().min(0).max(TASK_LIMITS.MAX_VERSION),
    createdAt: IsoInstantSchema,
    updatedAt: IsoInstantSchema,
  })
  .meta({ id: 'TaskResponse' });

export type TaskResponse = z.infer<typeof TaskResponseSchema>;

export const TaskBoardResponseSchema = z
  .object({
    items: z.array(TaskResponseSchema).max(TASK_LIMITS.MAX_BOARD_TASKS),
    total: z.number().int().min(0).max(TASK_LIMITS.MAX_BOARD_TASKS),
  })
  .meta({ id: 'TaskBoardResponse' });

export type TaskBoardResponse = z.infer<typeof TaskBoardResponseSchema>;

export const TaskListQuerySchema = z.object({
  status: TaskStatusSchema.optional(),
  priority: TaskPrioritySchema.optional(),
  assigneeId: UuidSchema.optional(),
  search: z.string().trim().max(TASK_LIMITS.SEARCH_MAX, 'validation.string.max').optional(),
});

export type TaskListQuery = z.infer<typeof TaskListQuerySchema>;

export const CreateTaskRequestSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(TASK_LIMITS.TITLE_MIN, 'validation.string.min')
      .max(TASK_LIMITS.TITLE_MAX, 'validation.string.max'),
    description: z.string().trim().max(TASK_LIMITS.DESCRIPTION_MAX, 'validation.string.max').default(''),
    status: TaskStatusSchema.default(TASK_STATUSES.BACKLOG),
    priority: TaskPrioritySchema.default(TASK_PRIORITIES.MEDIUM),
    assigneeId: UuidSchema.nullable().optional(),
    dueOn: UtcDaySchema.nullable().optional(),
  })
  .meta({ id: 'CreateTaskRequest' });

export type CreateTaskRequest = z.infer<typeof CreateTaskRequestSchema>;

export const UpdateTaskRequestSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(TASK_LIMITS.TITLE_MIN, 'validation.string.min')
      .max(TASK_LIMITS.TITLE_MAX, 'validation.string.max')
      .optional(),
    description: z.string().trim().max(TASK_LIMITS.DESCRIPTION_MAX, 'validation.string.max').optional(),
    status: TaskStatusSchema.optional(),
    priority: TaskPrioritySchema.optional(),
    position: z.number().int().min(0).max(TASK_LIMITS.MAX_POSITION).optional(),
    assigneeId: UuidSchema.nullable().optional(),
    dueOn: UtcDaySchema.nullable().optional(),
    version: z.number().int().min(0).max(TASK_LIMITS.MAX_VERSION),
  })
  .meta({ id: 'UpdateTaskRequest' });

export type UpdateTaskRequest = z.infer<typeof UpdateTaskRequestSchema>;
