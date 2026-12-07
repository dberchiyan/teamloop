import {
  PRODUCT_LIMITS,
  type ProductStatus,
  ProductStatusSchema,
  type ProductTaskStats,
  TASK_STATUSES,
  USER_ROLES,
  type UserRole,
  UserRoleSchema,
} from '@teamloop/contracts';
import { and, asc, count, eq, inArray } from 'drizzle-orm';

import type { TxHost } from '../../common/db/tx-host.js';
import type { Actor } from '../../common/security/actor.js';
import { users } from '../../db/schema/auth.schema.js';
import { products } from '../../db/schema/product.schema.js';
import { tasks } from '../../db/schema/task.schema.js';
import { teamMembers, teams } from '../../db/schema/team.schema.js';

export interface ProductMemberRecord {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly role: UserRole;
  readonly isActive: boolean;
}

export interface ProductRecord {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly status: ProductStatus;
  readonly teamId: string;
  readonly teamName: string;
  readonly members: readonly ProductMemberRecord[];
  readonly stats: ProductTaskStats;
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

const productColumns = {
  id: products.id,
  code: products.code,
  name: products.name,
  description: products.description,
  status: products.status,
  teamId: products.teamId,
  teamName: teams.name,
  version: products.version,
  createdAt: products.createdAt,
  updatedAt: products.updatedAt,
};

const emptyStats = (): ProductTaskStats => ({
  backlog: 0,
  todo: 0,
  inProgress: 0,
  inReview: 0,
  done: 0,
  total: 0,
});

/** CORE-22 & DATA-1..5: Tenant-scoped product repository with SQL-aggregated task stats. */
export class ProductRepo {
  constructor(private readonly txHost: TxHost) {}

  public async findAllForActor(tenantId: string, actor: Actor): Promise<ProductRecord[]> {
    const rawRows =
      actor.role === USER_ROLES.PROJECT_MANAGER
        ? await this.txHost.db
            .select(productColumns)
            .from(products)
            .innerJoin(teams, and(eq(teams.tenantId, products.tenantId), eq(teams.id, products.teamId)))
            .where(eq(products.tenantId, tenantId))
            .orderBy(asc(products.name), asc(products.id))
            .limit(PRODUCT_LIMITS.MAX_PRODUCTS)
        : await this.txHost.db
            .select(productColumns)
            .from(products)
            .innerJoin(teams, and(eq(teams.tenantId, products.tenantId), eq(teams.id, products.teamId)))
            .innerJoin(
              teamMembers,
              and(
                eq(teamMembers.tenantId, products.tenantId),
                eq(teamMembers.teamId, products.teamId),
                eq(teamMembers.userId, actor.userId),
              ),
            )
            .where(eq(products.tenantId, tenantId))
            .orderBy(asc(products.name), asc(products.id))
            .limit(PRODUCT_LIMITS.MAX_PRODUCTS);

    if (rawRows.length === 0) {
      return [];
    }
    return this.hydrateProducts(tenantId, rawRows);
  }

  public async findById(tenantId: string, productId: string): Promise<ProductRecord | undefined> {
    const [row] = await this.txHost.db
      .select(productColumns)
      .from(products)
      .innerJoin(teams, and(eq(teams.tenantId, products.tenantId), eq(teams.id, products.teamId)))
      .where(and(eq(products.tenantId, tenantId), eq(products.id, productId)))
      .limit(1);

    if (!row) {
      return undefined;
    }
    const hydrated = await this.hydrateProducts(tenantId, [row]);
    return hydrated[0];
  }

  public async existsTeam(tenantId: string, teamId: string): Promise<boolean> {
    const [row] = await this.txHost.db
      .select({ id: teams.id })
      .from(teams)
      .where(and(eq(teams.tenantId, tenantId), eq(teams.id, teamId)))
      .limit(1);
    return row !== undefined;
  }

  public async create(input: {
    readonly tenantId: string;
    readonly code: string;
    readonly name: string;
    readonly description: string;
    readonly status: ProductStatus;
    readonly teamId: string;
    readonly actorId: string;
    readonly now: Date;
  }): Promise<string> {
    const [row] = await this.txHost.db
      .insert(products)
      .values({
        tenantId: input.tenantId,
        code: input.code,
        name: input.name,
        description: input.description,
        status: input.status,
        teamId: input.teamId,
        createdAt: input.now,
        updatedAt: input.now,
        createdBy: input.actorId,
        updatedBy: input.actorId,
      })
      .returning({ id: products.id });

    if (!row) {
      throw new Error('Failed to create product.');
    }
    return row.id;
  }

  public async update(input: {
    readonly tenantId: string;
    readonly productId: string;
    readonly name: string;
    readonly description: string;
    readonly status: ProductStatus;
    readonly teamId: string;
    readonly version: number;
    readonly actorId: string;
    readonly now: Date;
  }): Promise<boolean> {
    const updated = await this.txHost.db
      .update(products)
      .set({
        name: input.name,
        description: input.description,
        status: input.status,
        teamId: input.teamId,
        updatedAt: input.now,
        updatedBy: input.actorId,
        version: input.version + 1,
      })
      .where(
        and(
          eq(products.tenantId, input.tenantId),
          eq(products.id, input.productId),
          eq(products.version, input.version),
        ),
      )
      .returning({ id: products.id });
    return updated.length > 0;
  }

  public async delete(tenantId: string, productId: string): Promise<boolean> {
    const deleted = await this.txHost.db
      .delete(products)
      .where(and(eq(products.tenantId, tenantId), eq(products.id, productId)))
      .returning({ id: products.id });
    return deleted.length > 0;
  }

  private async hydrateProducts(
    tenantId: string,
    rows: readonly {
      id: string;
      code: string;
      name: string;
      description: string;
      status: string;
      teamId: string;
      teamName: string;
      version: number;
      createdAt: Date;
      updatedAt: Date;
    }[],
  ): Promise<ProductRecord[]> {
    const productIds = rows.map((row) => row.id);
    const teamIds = [...new Set(rows.map((row) => row.teamId))];

    const [memberRows, statRows] = await Promise.all([
      this.txHost.db
        .select({
          teamId: teamMembers.teamId,
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          role: users.role,
          isActive: users.isActive,
        })
        .from(teamMembers)
        .innerJoin(users, and(eq(users.tenantId, teamMembers.tenantId), eq(users.id, teamMembers.userId)))
        .where(and(eq(teamMembers.tenantId, tenantId), inArray(teamMembers.teamId, teamIds)))
        .orderBy(asc(users.fullName)),
      this.txHost.db
        .select({
          productId: tasks.productId,
          status: tasks.status,
          total: count(),
        })
        .from(tasks)
        .where(and(eq(tasks.tenantId, tenantId), inArray(tasks.productId, productIds)))
        .groupBy(tasks.productId, tasks.status),
    ]);

    const membersByTeam = new Map<string, ProductMemberRecord[]>();
    for (const row of memberRows) {
      const list = membersByTeam.get(row.teamId) ?? [];
      list.push({
        id: row.id,
        fullName: row.fullName,
        email: row.email,
        role: UserRoleSchema.parse(row.role),
        isActive: row.isActive,
      });
      membersByTeam.set(row.teamId, list);
    }

    const statsByProduct = new Map<string, ProductTaskStats>();
    for (const row of statRows) {
      const current = statsByProduct.get(row.productId) ?? emptyStats();
      const n = row.total;
      const next: ProductTaskStats = {
        backlog: current.backlog + (row.status === TASK_STATUSES.BACKLOG ? n : 0),
        todo: current.todo + (row.status === TASK_STATUSES.TODO ? n : 0),
        inProgress: current.inProgress + (row.status === TASK_STATUSES.IN_PROGRESS ? n : 0),
        inReview: current.inReview + (row.status === TASK_STATUSES.IN_REVIEW ? n : 0),
        done: current.done + (row.status === TASK_STATUSES.DONE ? n : 0),
        total: current.total + n,
      };
      statsByProduct.set(row.productId, next);
    }

    return rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      description: row.description,
      status: ProductStatusSchema.parse(row.status),
      teamId: row.teamId,
      teamName: row.teamName,
      members: membersByTeam.get(row.teamId) ?? [],
      stats: statsByProduct.get(row.id) ?? emptyStats(),
      version: row.version,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  }
}
