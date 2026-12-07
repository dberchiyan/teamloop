import {
  TASK_LIMITS,
  type TaskPriority,
  TaskPrioritySchema,
  type TaskStatus,
  TaskStatusSchema,
  type UserRole,
  UserRoleSchema,
} from '@teamloop/contracts';
import { and, asc, count, eq, ilike, or, type SQL, sql } from 'drizzle-orm';

import type { TxHost } from '../../common/db/tx-host.js';
import { users } from '../../db/schema/auth.schema.js';
import { products } from '../../db/schema/product.schema.js';
import { tasks } from '../../db/schema/task.schema.js';
import { teamMembers } from '../../db/schema/team.schema.js';
import type { PositionUpdate } from './task.position.js';

export interface TaskAssigneeRecord {
  readonly id: string;
  readonly fullName: string;
  readonly role: UserRole;
}

export interface TaskRecord {
  readonly id: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly number: number;
  readonly key: string;
  readonly title: string;
  readonly description: string;
  readonly status: TaskStatus;
  readonly priority: TaskPriority;
  readonly position: number;
  readonly assignee: TaskAssigneeRecord | null;
  readonly dueOn: string | null;
  readonly createdBy: string | null;
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface TaskFilter {
  readonly status?: TaskStatus;
  readonly priority?: TaskPriority;
  readonly assigneeId?: string;
  readonly search?: string;
}

const taskColumns = {
  id: tasks.id,
  productId: tasks.productId,
  productCode: products.code,
  productName: products.name,
  number: tasks.number,
  title: tasks.title,
  description: tasks.description,
  status: tasks.status,
  priority: tasks.priority,
  position: tasks.position,
  assigneeId: users.id,
  assigneeFullName: users.fullName,
  assigneeRole: users.role,
  dueOn: tasks.dueOn,
  createdBy: tasks.createdBy,
  version: tasks.version,
  createdAt: tasks.createdAt,
  updatedAt: tasks.updatedAt,
};

/** DATA-7: Pure SQL filter builder for product board task queries. */
const taskWhere = (tenantId: string, productId: string, filter: TaskFilter): SQL | undefined => {
  const conditions: SQL[] = [eq(tasks.tenantId, tenantId), eq(tasks.productId, productId)];
  if (filter.status) {
    conditions.push(eq(tasks.status, filter.status));
  }
  if (filter.priority) {
    conditions.push(eq(tasks.priority, filter.priority));
  }
  if (filter.assigneeId) {
    conditions.push(eq(tasks.assigneeId, filter.assigneeId));
  }
  if (filter.search) {
    const pattern = `%${filter.search}%`;
    const searchCond = or(ilike(tasks.title, pattern), ilike(tasks.description, pattern));
    if (searchCond) {
      conditions.push(searchCond);
    }
  }
  return and(...conditions);
};

const toTaskRecord = (row: {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  number: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  position: number;
  assigneeId: string | null;
  assigneeFullName: string | null;
  assigneeRole: string | null;
  dueOn: string | null;
  createdBy: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}): TaskRecord => ({
  id: row.id,
  productId: row.productId,
  productCode: row.productCode,
  productName: row.productName,
  number: row.number,
  key: `${row.productCode}-${row.number}`,
  title: row.title,
  description: row.description,
  status: TaskStatusSchema.parse(row.status),
  priority: TaskPrioritySchema.parse(row.priority),
  position: row.position,
  assignee:
    row.assigneeId && row.assigneeFullName && row.assigneeRole
      ? {
          id: row.assigneeId,
          fullName: row.assigneeFullName,
          role: UserRoleSchema.parse(row.assigneeRole),
        }
      : null,
  dueOn: row.dueOn,
  createdBy: row.createdBy,
  version: row.version,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

/** CORE-22 & DATA-1..5: Tenant-scoped task board repository with atomic sequence allocation. */
export class TaskRepo {
  constructor(private readonly txHost: TxHost) {}

  public async findAllByProduct(tenantId: string, productId: string, filter: TaskFilter): Promise<TaskRecord[]> {
    const rows = await this.txHost.db
      .select(taskColumns)
      .from(tasks)
      .innerJoin(products, and(eq(products.tenantId, tasks.tenantId), eq(products.id, tasks.productId)))
      .leftJoin(users, and(eq(users.tenantId, tasks.tenantId), eq(users.id, tasks.assigneeId)))
      .where(taskWhere(tenantId, productId, filter))
      .orderBy(asc(tasks.position), asc(tasks.createdAt))
      .limit(TASK_LIMITS.MAX_BOARD_TASKS);

    return rows.map(toTaskRecord);
  }

  public async findById(tenantId: string, productId: string, taskId: string): Promise<TaskRecord | undefined> {
    const [row] = await this.txHost.db
      .select(taskColumns)
      .from(tasks)
      .innerJoin(products, and(eq(products.tenantId, tasks.tenantId), eq(products.id, tasks.productId)))
      .leftJoin(users, and(eq(users.tenantId, tasks.tenantId), eq(users.id, tasks.assigneeId)))
      .where(and(eq(tasks.tenantId, tenantId), eq(tasks.productId, productId), eq(tasks.id, taskId)))
      .limit(1);

    return row ? toTaskRecord(row) : undefined;
  }

  public async countByProduct(tenantId: string, productId: string): Promise<number> {
    const [row] = await this.txHost.db
      .select({ total: count() })
      .from(tasks)
      .where(and(eq(tasks.tenantId, tenantId), eq(tasks.productId, productId)));
    return row?.total ?? 0;
  }

  /** SEC-21: Atomically increment product.task_seq inside the write transaction to avoid duplicate task keys. */
  public async allocateTaskNumber(
    tenantId: string,
    productId: string,
  ): Promise<{ number: number; teamId: string } | undefined> {
    const [row] = await this.txHost.db
      .update(products)
      .set({ taskSeq: sql`${products.taskSeq} + 1` })
      .where(and(eq(products.tenantId, tenantId), eq(products.id, productId)))
      .returning({ number: products.taskSeq, teamId: products.teamId });
    return row;
  }

  public async findProductTeamId(tenantId: string, productId: string): Promise<string | undefined> {
    const [row] = await this.txHost.db
      .select({ teamId: products.teamId })
      .from(products)
      .where(and(eq(products.tenantId, tenantId), eq(products.id, productId)))
      .limit(1);
    return row?.teamId;
  }

  public async isMemberOfTeam(tenantId: string, teamId: string, userId: string): Promise<boolean> {
    const [row] = await this.txHost.db
      .select({ userId: teamMembers.userId })
      .from(teamMembers)
      .where(and(eq(teamMembers.tenantId, tenantId), eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId)))
      .limit(1);
    return row !== undefined;
  }

  public async findColumnOrder(
    tenantId: string,
    productId: string,
    status: TaskStatus,
  ): Promise<{ id: string; position: number }[]> {
    return this.txHost.db
      .select({ id: tasks.id, position: tasks.position })
      .from(tasks)
      .where(and(eq(tasks.tenantId, tenantId), eq(tasks.productId, productId), eq(tasks.status, status)))
      .orderBy(asc(tasks.position), asc(tasks.createdAt));
  }

  public async create(input: {
    readonly tenantId: string;
    readonly productId: string;
    readonly number: number;
    readonly title: string;
    readonly description: string;
    readonly status: TaskStatus;
    readonly priority: TaskPriority;
    readonly position: number;
    readonly assigneeId: string | null;
    readonly dueOn: string | null;
    readonly actorId: string;
    readonly now: Date;
  }): Promise<string> {
    const [row] = await this.txHost.db
      .insert(tasks)
      .values({
        tenantId: input.tenantId,
        productId: input.productId,
        number: input.number,
        title: input.title,
        description: input.description,
        status: input.status,
        priority: input.priority,
        position: input.position,
        assigneeId: input.assigneeId,
        dueOn: input.dueOn,
        createdAt: input.now,
        updatedAt: input.now,
        createdBy: input.actorId,
        updatedBy: input.actorId,
      })
      .returning({ id: tasks.id });

    if (!row) {
      throw new Error('Failed to create task.');
    }
    return row.id;
  }

  /** DATA-16: Optimistic lock update returning false on stale version. */
  public async update(input: {
    readonly tenantId: string;
    readonly productId: string;
    readonly taskId: string;
    readonly title: string;
    readonly description: string;
    readonly status: TaskStatus;
    readonly priority: TaskPriority;
    readonly position: number;
    readonly assigneeId: string | null;
    readonly dueOn: string | null;
    readonly version: number;
    readonly actorId: string;
    readonly now: Date;
  }): Promise<boolean> {
    const updated = await this.txHost.db
      .update(tasks)
      .set({
        title: input.title,
        description: input.description,
        status: input.status,
        priority: input.priority,
        position: input.position,
        assigneeId: input.assigneeId,
        dueOn: input.dueOn,
        updatedAt: input.now,
        updatedBy: input.actorId,
        version: input.version + 1,
      })
      .where(
        and(
          eq(tasks.tenantId, input.tenantId),
          eq(tasks.productId, input.productId),
          eq(tasks.id, input.taskId),
          eq(tasks.version, input.version),
        ),
      )
      .returning({ id: tasks.id });
    return updated.length > 0;
  }

  /** Batch-update sibling task positions in a single SQL UPDATE FROM VALUES statement (DATA-3). */
  public async applyPositionUpdates(
    tenantId: string,
    productId: string,
    updates: readonly PositionUpdate[],
  ): Promise<void> {
    if (updates.length === 0) {
      return;
    }
    const tuples = updates.map((u) => sql`(${u.id}::uuid, ${u.position}::integer)`);
    await this.txHost.db.execute(sql`
      UPDATE tasks AS t
      SET position = v.pos
      FROM (VALUES ${sql.join(tuples, sql`, `)}) AS v(id, pos)
      WHERE t.tenant_id = ${tenantId}::uuid
        AND t.product_id = ${productId}::uuid
        AND t.id = v.id
    `);
  }

  public async delete(tenantId: string, productId: string, taskId: string): Promise<boolean> {
    const deleted = await this.txHost.db
      .delete(tasks)
      .where(and(eq(tasks.tenantId, tenantId), eq(tasks.productId, productId), eq(tasks.id, taskId)))
      .returning({ id: tasks.id });
    return deleted.length > 0;
  }
}
