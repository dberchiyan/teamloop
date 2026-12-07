import { sql } from 'drizzle-orm';
import { foreignKey, index, integer, pgTable, primaryKey, timestamp, unique, uuid, varchar } from 'drizzle-orm/pg-core';

import { tenants, users } from './auth.schema.js';

const TIMESTAMP_PRECISION = 3;

/** SCH-10: Tenant-scoped teams grouping developers, project managers, and QA engineers. */
export const teams = pgTable(
  'teams',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'restrict' }),
    name: varchar('name', { length: 80 }).notNull(),
    description: varchar('description', { length: 500 }).notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
    createdBy: uuid('created_by'),
    updatedBy: uuid('updated_by'),
    version: integer('version').notNull().default(0),
  },
  (table) => [
    unique('uq_teams_tenant_id_id').on(table.tenantId, table.id),
    unique('uq_teams_tenant_id_name').on(table.tenantId, table.name),
    index('idx_teams_tenant_id').on(table.tenantId),
  ],
);

/** SCH-10: Immutable join table linking workspace users to teams within the same tenant. */
export const teamMembers = pgTable(
  'team_members',
  {
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'restrict' }),
    teamId: uuid('team_id').notNull(),
    userId: uuid('user_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
    createdBy: uuid('created_by'),
  },
  (table) => [
    primaryKey({ name: 'pk_team_members', columns: [table.tenantId, table.teamId, table.userId] }),
    foreignKey({
      columns: [table.tenantId, table.teamId],
      foreignColumns: [teams.tenantId, teams.id],
      name: 'fk_team_members_tenant_team',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.tenantId, table.userId],
      foreignColumns: [users.tenantId, users.id],
      name: 'fk_team_members_tenant_user',
    }).onDelete('cascade'),
    index('idx_team_members_tenant_user').on(table.tenantId, table.userId),
  ],
);
