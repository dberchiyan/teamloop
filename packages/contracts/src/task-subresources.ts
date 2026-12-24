import { z } from 'zod';

import { IsoInstantSchema, UuidSchema } from './common.js';
import {
  TASK_ACTIVITY_ACTION_VALUES,
  TASK_LIMITS,
  TaskAssigneeSchema,
  TaskPrioritySchema,
  TaskStatusSchema,
} from './task.js';

export const TaskActivityActionSchema = z.enum(TASK_ACTIVITY_ACTION_VALUES).meta({ id: 'TaskActivityAction' });

export const ProductTaskCommentParamsSchema = z.object({
  productId: UuidSchema,
  taskId: UuidSchema,
  commentId: UuidSchema,
});

export type ProductTaskCommentParams = z.infer<typeof ProductTaskCommentParamsSchema>;

export const ProductTaskChecklistParamsSchema = z.object({
  productId: UuidSchema,
  taskId: UuidSchema,
  itemId: UuidSchema,
});

export type ProductTaskChecklistParams = z.infer<typeof ProductTaskChecklistParamsSchema>;

export const TaskChildSummarySchema = z
  .object({
    id: UuidSchema,
    key: z.string().max(TASK_LIMITS.KEY_MAX),
    title: z.string().max(TASK_LIMITS.TITLE_MAX),
    status: TaskStatusSchema,
    priority: TaskPrioritySchema,
    assignee: TaskAssigneeSchema.nullable(),
  })
  .meta({ id: 'TaskChildSummary' });

export type TaskChildSummary = z.infer<typeof TaskChildSummarySchema>;

export const TaskCommentResponseSchema = z
  .object({
    id: UuidSchema,
    taskId: UuidSchema,
    body: z.string().max(TASK_LIMITS.COMMENT_MAX),
    author: TaskAssigneeSchema.nullable(),
    createdAt: IsoInstantSchema,
    updatedAt: IsoInstantSchema,
  })
  .meta({ id: 'TaskCommentResponse' });

export type TaskCommentResponse = z.infer<typeof TaskCommentResponseSchema>;

export const CreateTaskCommentRequestSchema = z
  .object({
    body: z
      .string()
      .trim()
      .min(TASK_LIMITS.COMMENT_MIN, 'validation.string.min')
      .max(TASK_LIMITS.COMMENT_MAX, 'validation.string.max'),
  })
  .meta({ id: 'CreateTaskCommentRequest' });

export type CreateTaskCommentRequest = z.infer<typeof CreateTaskCommentRequestSchema>;

export const TaskActivityResponseSchema = z
  .object({
    id: UuidSchema,
    taskId: UuidSchema,
    action: TaskActivityActionSchema,
    actor: TaskAssigneeSchema.nullable(),
    fromValue: z.string().max(TASK_LIMITS.ACTIVITY_VALUE_MAX).nullable(),
    toValue: z.string().max(TASK_LIMITS.ACTIVITY_VALUE_MAX).nullable(),
    createdAt: IsoInstantSchema,
  })
  .meta({ id: 'TaskActivityResponse' });

export type TaskActivityResponse = z.infer<typeof TaskActivityResponseSchema>;

export const TaskChecklistItemResponseSchema = z
  .object({
    id: UuidSchema,
    taskId: UuidSchema,
    title: z.string().max(TASK_LIMITS.CHECKLIST_TITLE_MAX),
    isCompleted: z.boolean(),
    position: z.number().int().min(0).max(TASK_LIMITS.MAX_CHECKLIST_ITEMS_PER_TASK),
    createdAt: IsoInstantSchema,
    updatedAt: IsoInstantSchema,
  })
  .meta({ id: 'TaskChecklistItemResponse' });

export type TaskChecklistItemResponse = z.infer<typeof TaskChecklistItemResponseSchema>;

export const CreateTaskChecklistItemRequestSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(TASK_LIMITS.CHECKLIST_TITLE_MIN, 'validation.string.min')
      .max(TASK_LIMITS.CHECKLIST_TITLE_MAX, 'validation.string.max'),
  })
  .meta({ id: 'CreateTaskChecklistItemRequest' });

export type CreateTaskChecklistItemRequest = z.infer<typeof CreateTaskChecklistItemRequestSchema>;

export const UpdateTaskChecklistItemRequestSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(TASK_LIMITS.CHECKLIST_TITLE_MIN, 'validation.string.min')
      .max(TASK_LIMITS.CHECKLIST_TITLE_MAX, 'validation.string.max')
      .optional(),
    isCompleted: z.boolean().optional(),
  })
  .meta({ id: 'UpdateTaskChecklistItemRequest' });

export type UpdateTaskChecklistItemRequest = z.infer<typeof UpdateTaskChecklistItemRequestSchema>;

export const TaskTimelineResponseSchema = z
  .object({
    comments: z.array(TaskCommentResponseSchema).max(TASK_LIMITS.MAX_COMMENTS_PER_TASK),
    activities: z.array(TaskActivityResponseSchema).max(TASK_LIMITS.MAX_ACTIVITY_EVENTS),
    checklist: z.array(TaskChecklistItemResponseSchema).max(TASK_LIMITS.MAX_CHECKLIST_ITEMS_PER_TASK),
    children: z.array(TaskChildSummarySchema).max(TASK_LIMITS.MAX_BOARD_TASKS),
  })
  .meta({ id: 'TaskTimelineResponse' });

export type TaskTimelineResponse = z.infer<typeof TaskTimelineResponseSchema>;
