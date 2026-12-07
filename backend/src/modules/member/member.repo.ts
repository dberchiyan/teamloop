import { TASK_STATUSES, USER_ROLES, type UserRole, UserRoleSchema } from '@teamloop/contracts';
import { and, asc, count, eq, ilike, inArray, or, type SQL } from 'drizzle-orm';

import type { TxHost } from '../../common/db/tx-host.js';
import { users } from '../../db/schema/auth.schema.js';
import { tasks } from '../../db/schema/task.schema.js';
import { teamMembers } from '../../db/schema/team.schema.js';

export interface MemberRecord {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly role: UserRole;
  readonly isActive: boolean;
  readonly assignedTaskCount: number;
  readonly completedTaskCount: number;
  readonly teamIds: readonly string[];
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface MemberFilter {
  readonly role?: UserRole;
  readonly search?: string;
}

const memberColumns = {
  id: users.id,
  email: users.email,
  fullName: users.fullName,
  role: users.role,
  isActive: users.isActive,
  version: users.version,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

/** DATA-7: Pure SQL filter builder for member listing. */
const memberWhere = (tenantId: string, filter: MemberFilter): SQL | undefined => {
  const conditions: SQL[] = [eq(users.tenantId, tenantId)];
  if (filter.role) {
    conditions.push(eq(users.role, filter.role));
  }
  if (filter.search) {
    const pattern = `%${filter.search}%`;
    const searchCond = or(ilike(users.fullName, pattern), ilike(users.email, pattern));
    if (searchCond) {
      conditions.push(searchCond);
    }
  }
  return and(...conditions);
};

/** CORE-22 & DATA-1..5: Tenant-scoped member repository with batched relation loading. */
export class MemberRepo {
  constructor(private readonly txHost: TxHost) {}

  public async findPage(
    tenantId: string,
    filter: MemberFilter,
    page: number,
    size: number,
  ): Promise<{ items: MemberRecord[]; total: number }> {
    const whereClause = memberWhere(tenantId, filter);
    const offset = (page - 1) * size;

    const [totalRows, rawRows] = await Promise.all([
      this.txHost.db.select({ total: count() }).from(users).where(whereClause),
      this.txHost.db
        .select(memberColumns)
        .from(users)
        .where(whereClause)
        .orderBy(asc(users.fullName), asc(users.id))
        .limit(size)
        .offset(offset),
    ]);

    const total = totalRows[0]?.total ?? 0;
    if (rawRows.length === 0) {
      return { items: [], total };
    }

    const items = await this.hydrateMembers(tenantId, rawRows);
    return { items, total };
  }

  public async findById(tenantId: string, memberId: string): Promise<MemberRecord | undefined> {
    const [row] = await this.txHost.db
      .select(memberColumns)
      .from(users)
      .where(and(eq(users.tenantId, tenantId), eq(users.id, memberId)))
      .limit(1);

    if (!row) {
      return undefined;
    }
    const hydrated = await this.hydrateMembers(tenantId, [row]);
    return hydrated[0];
  }

  public async countActiveProjectManagers(tenantId: string): Promise<number> {
    const [row] = await this.txHost.db
      .select({ total: count() })
      .from(users)
      .where(and(eq(users.tenantId, tenantId), eq(users.role, USER_ROLES.PROJECT_MANAGER), eq(users.isActive, true)));
    return row?.total ?? 0;
  }

  public async create(input: {
    readonly tenantId: string;
    readonly email: string;
    readonly fullName: string;
    readonly passwordHash: string;
    readonly role: UserRole;
    readonly actorId: string;
    readonly now: Date;
  }): Promise<MemberRecord> {
    const [row] = await this.txHost.db
      .insert(users)
      .values({
        tenantId: input.tenantId,
        email: input.email,
        fullName: input.fullName,
        passwordHash: input.passwordHash,
        role: input.role,
        isActive: true,
        createdAt: input.now,
        updatedAt: input.now,
        createdBy: input.actorId,
        updatedBy: input.actorId,
      })
      .returning(memberColumns);

    if (!row) {
      throw new Error('Failed to create member.');
    }
    return {
      ...row,
      role: UserRoleSchema.parse(row.role),
      assignedTaskCount: 0,
      completedTaskCount: 0,
      teamIds: [],
    };
  }

  /** DATA-16: Optimistic lock update returning false when version mismatches. */
  public async update(input: {
    readonly tenantId: string;
    readonly memberId: string;
    readonly fullName: string;
    readonly role: UserRole;
    readonly isActive: boolean;
    readonly version: number;
    readonly actorId: string;
    readonly now: Date;
  }): Promise<boolean> {
    const updated = await this.txHost.db
      .update(users)
      .set({
        fullName: input.fullName,
        role: input.role,
        isActive: input.isActive,
        updatedAt: input.now,
        updatedBy: input.actorId,
        version: input.version + 1,
      })
      .where(and(eq(users.tenantId, input.tenantId), eq(users.id, input.memberId), eq(users.version, input.version)))
      .returning({ id: users.id });
    return updated.length > 0;
  }

  public async delete(tenantId: string, memberId: string): Promise<boolean> {
    const deleted = await this.txHost.db
      .delete(users)
      .where(and(eq(users.tenantId, tenantId), eq(users.id, memberId)))
      .returning({ id: users.id });
    return deleted.length > 0;
  }

  private async hydrateMembers(
    tenantId: string,
    rows: readonly {
      id: string;
      email: string;
      fullName: string;
      role: string;
      isActive: boolean;
      version: number;
      createdAt: Date;
      updatedAt: Date;
    }[],
  ): Promise<MemberRecord[]> {
    const userIds = rows.map((row) => row.id);
    const [memberships, taskCounts] = await Promise.all([
      this.txHost.db
        .select({ userId: teamMembers.userId, teamId: teamMembers.teamId })
        .from(teamMembers)
        .where(and(eq(teamMembers.tenantId, tenantId), inArray(teamMembers.userId, userIds))),
      this.txHost.db
        .select({
          assigneeId: tasks.assigneeId,
          status: tasks.status,
          total: count(),
        })
        .from(tasks)
        .where(and(eq(tasks.tenantId, tenantId), inArray(tasks.assigneeId, userIds)))
        .groupBy(tasks.assigneeId, tasks.status),
    ]);

    const teamMap = new Map<string, string[]>();
    for (const m of memberships) {
      const list = teamMap.get(m.userId) ?? [];
      list.push(m.teamId);
      teamMap.set(m.userId, list);
    }

    const assignedMap = new Map<string, number>();
    const doneMap = new Map<string, number>();
    for (const item of taskCounts) {
      if (!item.assigneeId) {
        continue;
      }
      const n = item.total;
      assignedMap.set(item.assigneeId, (assignedMap.get(item.assigneeId) ?? 0) + n);
      if (item.status === TASK_STATUSES.DONE) {
        doneMap.set(item.assigneeId, (doneMap.get(item.assigneeId) ?? 0) + n);
      }
    }

    return rows.map((row) => ({
      id: row.id,
      email: row.email,
      fullName: row.fullName,
      role: UserRoleSchema.parse(row.role),
      isActive: row.isActive,
      assignedTaskCount: assignedMap.get(row.id) ?? 0,
      completedTaskCount: doneMap.get(row.id) ?? 0,
      teamIds: teamMap.get(row.id) ?? [],
      version: row.version,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  }
}
