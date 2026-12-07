import { sql } from 'drizzle-orm';
import { date, foreignKey, index, integer, pgTable, timestamp, unique, uuid, varchar } from 'drizzle-orm/pg-core';

import { tenants } from './auth.schema.js';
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
  ],
);
