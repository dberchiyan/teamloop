import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  char,
  foreignKey,
  index,
  integer,
  pgTable,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

const TIMESTAMP_PRECISION = 3;

/** SCH-10: Workspace tenant accounts isolating all domain tables via tenant_id + RLS. */
export const tenants = pgTable('tenants', {
  id: uuid('id')
    .primaryKey()
    .default(sql`uuidv7()`),
  name: varchar('name', { length: 120 }).notNull(),
  slug: varchar('slug', { length: 120 }).notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
  version: integer('version').notNull().default(0),
});

/** SCH-10: Tenant-scoped workspace users with role (project_manager | developer | qa). */
export const users = pgTable(
  'users',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'restrict' }),
    email: varchar('email', { length: 254 }).notNull().unique(),
    fullName: varchar('full_name', { length: 120 }).notNull(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    role: varchar('role', { length: 32 }).notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
    createdBy: uuid('created_by'),
    updatedBy: uuid('updated_by'),
    version: integer('version').notNull().default(0),
  },
  (table) => [
    unique('uq_users_tenant_id_id').on(table.tenantId, table.id),
    index('idx_users_tenant_id').on(table.tenantId),
  ],
);

/** SCH-10: Revocable server-side sessions storing SHA-256 token and CSRF digests. */
export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`uuidv7()`),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'restrict' }),
    userId: uuid('user_id').notNull(),
    tokenHash: char('token_hash', { length: 64 }).notNull().unique(),
    csrfTokenHash: char('csrf_token_hash', { length: 64 }).notNull(),
    ip: varchar('ip', { length: 64 }).notNull().default(''),
    userAgent: varchar('user_agent', { length: 256 }).notNull().default(''),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true, precision: TIMESTAMP_PRECISION })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, precision: TIMESTAMP_PRECISION }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.tenantId, table.userId],
      foreignColumns: [users.tenantId, users.id],
      name: 'fk_sessions_tenant_user',
    }).onDelete('cascade'),
    index('idx_sessions_tenant_user').on(table.tenantId, table.userId),
    index('idx_sessions_expires_at').on(table.expiresAt),
  ],
);

/** SCH-10: PostgreSQL-backed rate limiter buckets used by rate-limiter-flexible. */
export const rateLimits = pgTable(
  'rate_limits',
  {
    key: varchar('key', { length: 255 }).primaryKey(),
    points: integer('points').notNull().default(0),
    expire: bigint('expire', { mode: 'number' }),
  },
  (table) => [index('idx_rate_limits_expire').on(table.expire)],
);
