import { sql } from 'drizzle-orm';
import { foreignKey, index, integer, pgTable, timestamp, unique, uuid, varchar } from 'drizzle-orm/pg-core';

import { tenants } from './auth.schema.js';
import { teams } from './team.schema.js';

const TIMESTAMP_PRECISION = 3;

/** SCH-10: Products owned by a team, each hosting its own sequential task board. */
export const products = pgTable(
  'products',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'restrict' }),
    teamId: uuid('team_id').notNull(),
    code: varchar('code', { length: 8 }).notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    description: varchar('description', { length: 1000 }).notNull().default(''),
    status: varchar('status', { length: 32 }).notNull().default('active'),
    taskSeq: integer('task_seq').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
    createdBy: uuid('created_by'),
    updatedBy: uuid('updated_by'),
    version: integer('version').notNull().default(0),
  },
  (table) => [
    unique('uq_products_tenant_id_id').on(table.tenantId, table.id),
    unique('uq_products_tenant_id_code').on(table.tenantId, table.code),
    foreignKey({
      columns: [table.tenantId, table.teamId],
      foreignColumns: [teams.tenantId, teams.id],
      name: 'fk_products_tenant_team',
    }).onDelete('restrict'),
    index('idx_products_tenant_team').on(table.tenantId, table.teamId),
  ],
);
