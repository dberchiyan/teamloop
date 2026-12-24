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

export const TASK_TYPES = {
  TASK: 'task',
  STORY: 'story',
} as const;

export type TaskType = (typeof TASK_TYPES)[keyof typeof TASK_TYPES];

export const TASK_TYPE_VALUES = Object.values(TASK_TYPES) as [TaskType, ...TaskType[]];

export const TaskTypeSchema = z.enum(TASK_TYPE_VALUES).meta({ id: 'TaskType' });

export const TASK_ACTIVITY_ACTIONS = {
  CREATED: 'created',
  STATUS_CHANGED: 'status_changed',
  PRIORITY_CHANGED: 'priority_changed',
  ASSIGNEE_CHANGED: 'assignee_changed',
  DUE_DATE_CHANGED: 'due_date_changed',
  TITLE_CHANGED: 'title_changed',
  DESCRIPTION_CHANGED: 'description_changed',
  TYPE_CHANGED: 'type_changed',
  PARENT_CHANGED: 'parent_changed',
} as const;

export type TaskActivityAction = (typeof TASK_ACTIVITY_ACTIONS)[keyof typeof TASK_ACTIVITY_ACTIONS];

export const TASK_ACTIVITY_ACTION_VALUES = Object.values(TASK_ACTIVITY_ACTIONS) as [
  TaskActivityAction,
  ...TaskActivityAction[],
];

export const TASK_LIMITS = {
  TITLE_MIN: 2,
  TITLE_MAX: 180,
  DESCRIPTION_MAX: 4_000,
  COMMENT_MIN: 1,
  COMMENT_MAX: 2_000,
  CHECKLIST_TITLE_MIN: 1,
  CHECKLIST_TITLE_MAX: 180,
  ACTIVITY_VALUE_MAX: 240,
  SEARCH_MAX: 100,
  MAX_BOARD_TASKS: 500,
  MAX_COMMENTS_PER_TASK: 200,
  MAX_CHECKLIST_ITEMS_PER_TASK: 50,
  MAX_ACTIVITY_EVENTS: 200,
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
    type: TaskTypeSchema,
    parentId: UuidSchema.nullable(),
    parentKey: z.string().max(TASK_LIMITS.KEY_MAX).nullable(),
    parentTitle: z.string().max(TASK_LIMITS.TITLE_MAX).nullable(),
    title: z.string().max(TASK_LIMITS.TITLE_MAX),
    description: z.string().max(TASK_LIMITS.DESCRIPTION_MAX),
    status: TaskStatusSchema,
    priority: TaskPrioritySchema,
    position: z.number().int().min(0).max(TASK_LIMITS.MAX_POSITION),
    assignee: TaskAssigneeSchema.nullable(),
    dueOn: UtcDaySchema.nullable(),
    createdBy: UuidSchema.nullable(),
    commentCount: z.number().int().min(0).max(TASK_LIMITS.MAX_COMMENTS_PER_TASK),
    checklistTotal: z.number().int().min(0).max(TASK_LIMITS.MAX_CHECKLIST_ITEMS_PER_TASK),
    checklistCompleted: z.number().int().min(0).max(TASK_LIMITS.MAX_CHECKLIST_ITEMS_PER_TASK),
    childTotal: z.number().int().min(0).max(TASK_LIMITS.MAX_BOARD_TASKS),
    childDone: z.number().int().min(0).max(TASK_LIMITS.MAX_BOARD_TASKS),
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
  type: TaskTypeSchema.optional(),
  parentId: UuidSchema.optional(),
  status: TaskStatusSchema.optional(),
  priority: TaskPrioritySchema.optional(),
  assigneeId: UuidSchema.optional(),
  search: z.string().trim().max(TASK_LIMITS.SEARCH_MAX, 'validation.string.max').optional(),
});

export type TaskListQuery = z.infer<typeof TaskListQuerySchema>;

export const CreateTaskRequestSchema = z
  .object({
    type: TaskTypeSchema.default(TASK_TYPES.TASK),
    parentId: UuidSchema.nullable().optional(),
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
    type: TaskTypeSchema.optional(),
    parentId: UuidSchema.nullable().optional(),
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
