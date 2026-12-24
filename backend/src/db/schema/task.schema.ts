import { sql } from 'drizzle-orm';
import {
  boolean,
  date,
  foreignKey,
  index,
  integer,
  pgTable,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

import { tenants, users } from './auth.schema.js';
import { products } from './product.schema.js';

const TIMESTAMP_PRECISION = 3;

/** SCH-10: Kanban board tasks belonging to a product with 5 workflow columns and optimistic versioning. */
export const tasks = pgTable(
  'tasks',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'restrict' }),
    productId: uuid('product_id').notNull(),
    number: integer('number').notNull(),
    type: varchar('type', { length: 16 }).notNull().default('task'),
    parentId: uuid('parent_id'),
    title: varchar('title', { length: 180 }).notNull(),
    description: varchar('description', { length: 4000 }).notNull().default(''),
    status: varchar('status', { length: 32 }).notNull().default('backlog'),
    priority: varchar('priority', { length: 32 }).notNull().default('medium'),
    position: integer('position').notNull().default(0),
    assigneeId: uuid('assignee_id'),
    dueOn: date('due_on', { mode: 'string' }),
    createdAt: timestamp('created_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
    createdBy: uuid('created_by'),
    updatedBy: uuid('updated_by'),
    version: integer('version').notNull().default(0),
  },
  (table) => [
    unique('uq_tasks_tenant_id_id').on(table.tenantId, table.id),
    unique('uq_tasks_tenant_product_number').on(table.tenantId, table.productId, table.number),
    foreignKey({
      columns: [table.tenantId, table.productId],
      foreignColumns: [products.tenantId, products.id],
      name: 'fk_tasks_tenant_product',
    }).onDelete('cascade'),
    index('idx_tasks_board').on(table.tenantId, table.productId, table.status, table.position),
    index('idx_tasks_assignee').on(table.tenantId, table.assigneeId),
    index('idx_tasks_parent').on(table.tenantId, table.parentId),
    index('idx_tasks_type').on(table.tenantId, table.productId, table.type),
  ],
);

/** SCH-10: Tenant-scoped comments posted by product team members on a board task. */
export const taskComments = pgTable(
  'task_comments',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'restrict' }),
    taskId: uuid('task_id').notNull(),
    authorId: uuid('author_id'),
    body: varchar('body', { length: 2000 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
  },
  (table) => [
    unique('uq_task_comments_tenant_id_id').on(table.tenantId, table.id),
    foreignKey({
      columns: [table.tenantId, table.taskId],
      foreignColumns: [tasks.tenantId, tasks.id],
      name: 'fk_task_comments_tenant_task',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.tenantId, table.authorId],
      foreignColumns: [users.tenantId, users.id],
      name: 'fk_task_comments_tenant_author',
    }).onDelete('set null'),
    index('idx_task_comments_task').on(table.tenantId, table.taskId, table.createdAt),
    index('idx_task_comments_author').on(table.tenantId, table.authorId),
  ],
);

/** SCH-10: Tenant-scoped immutable activity history recorded for task creation and field transitions. */
export const taskActivities = pgTable(
  'task_activities',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'restrict' }),
    taskId: uuid('task_id').notNull(),
    actorId: uuid('actor_id'),
    action: varchar('action', { length: 40 }).notNull(),
    fromValue: varchar('from_value', { length: 240 }),
    toValue: varchar('to_value', { length: 240 }),
    createdAt: timestamp('created_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
  },
  (table) => [
    unique('uq_task_activities_tenant_id_id').on(table.tenantId, table.id),
    foreignKey({
      columns: [table.tenantId, table.taskId],
      foreignColumns: [tasks.tenantId, tasks.id],
      name: 'fk_task_activities_tenant_task',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.tenantId, table.actorId],
      foreignColumns: [users.tenantId, users.id],
      name: 'fk_task_activities_tenant_actor',
    }).onDelete('set null'),
    index('idx_task_activities_task').on(table.tenantId, table.taskId, table.createdAt),
    index('idx_task_activities_actor').on(table.tenantId, table.actorId),
  ],
);

/** SCH-10: Tenant-scoped subtasks / QA checklist items belonging to a board task. */
export const taskChecklistItems = pgTable(
  'task_checklist_items',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'restrict' }),
    taskId: uuid('task_id').notNull(),
    title: varchar('title', { length: 180 }).notNull(),
    isCompleted: boolean('is_completed').notNull().default(false),
    position: integer('position').notNull().default(0),
    createdBy: uuid('created_by'),
    createdAt: timestamp('created_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
  },
  (table) => [
    unique('uq_task_checklist_items_tenant_id_id').on(table.tenantId, table.id),
    foreignKey({
      columns: [table.tenantId, table.taskId],
      foreignColumns: [tasks.tenantId, tasks.id],
      name: 'fk_task_checklist_items_tenant_task',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.tenantId, table.createdBy],
      foreignColumns: [users.tenantId, users.id],
      name: 'fk_task_checklist_items_tenant_creator',
    }).onDelete('set null'),
    index('idx_task_checklist_items_task').on(table.tenantId, table.taskId, table.position, table.createdAt),
  ],
);
