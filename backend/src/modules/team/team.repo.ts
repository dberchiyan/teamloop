import { TEAM_LIMITS, type UserRole, UserRoleSchema } from '@teamloop/contracts';
import { and, asc, count, eq, inArray } from 'drizzle-orm';

import type { TxHost } from '../../common/db/tx-host.js';
import { users } from '../../db/schema/auth.schema.js';
import { products } from '../../db/schema/product.schema.js';
import { teamMembers, teams } from '../../db/schema/team.schema.js';

export interface TeamMemberRecord {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly role: UserRole;
  readonly isActive: boolean;
}

export interface TeamRecord {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly members: readonly TeamMemberRecord[];
  readonly productCount: number;
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

const teamColumns = {
  id: teams.id,
  name: teams.name,
  description: teams.description,
  version: teams.version,
  createdAt: teams.createdAt,
  updatedAt: teams.updatedAt,
};

/** CORE-22 & DATA-1..5: Tenant-scoped team repository with batched member and product aggregation. */
export class TeamRepo {
  constructor(private readonly txHost: TxHost) {}

  public async findAll(tenantId: string): Promise<TeamRecord[]> {
    const rawTeams = await this.txHost.db
      .select(teamColumns)
      .from(teams)
      .where(eq(teams.tenantId, tenantId))
      .orderBy(asc(teams.name), asc(teams.id))
      .limit(TEAM_LIMITS.MAX_TEAMS);

    if (rawTeams.length === 0) {
      return [];
    }
    return this.hydrateTeams(tenantId, rawTeams);
  }

  public async findById(tenantId: string, teamId: string): Promise<TeamRecord | undefined> {
    const [row] = await this.txHost.db
      .select(teamColumns)
      .from(teams)
      .where(and(eq(teams.tenantId, tenantId), eq(teams.id, teamId)))
      .limit(1);

    if (!row) {
      return undefined;
    }
    const hydrated = await this.hydrateTeams(tenantId, [row]);
    return hydrated[0];
  }

  public async countTenantUsersByIds(tenantId: string, userIds: readonly string[]): Promise<number> {
    if (userIds.length === 0) {
      return 0;
    }
    const [row] = await this.txHost.db
      .select({ total: count() })
      .from(users)
      .where(and(eq(users.tenantId, tenantId), inArray(users.id, [...userIds])));
    return row?.total ?? 0;
  }

  public async countLinkedProducts(tenantId: string, teamId: string): Promise<number> {
    const [row] = await this.txHost.db
      .select({ total: count() })
      .from(products)
      .where(and(eq(products.tenantId, tenantId), eq(products.teamId, teamId)));
    return row?.total ?? 0;
  }

  public async create(input: {
    readonly tenantId: string;
    readonly name: string;
    readonly description: string;
    readonly memberIds: readonly string[];
    readonly actorId: string;
    readonly now: Date;
  }): Promise<string> {
    const [created] = await this.txHost.db
      .insert(teams)
      .values({
        tenantId: input.tenantId,
        name: input.name,
        description: input.description,
        createdAt: input.now,
        updatedAt: input.now,
        createdBy: input.actorId,
        updatedBy: input.actorId,
      })
      .returning({ id: teams.id });

    if (!created) {
      throw new Error('Failed to create team.');
    }

    if (input.memberIds.length > 0) {
      const uniqueIds = [...new Set(input.memberIds)];
      await this.txHost.db.insert(teamMembers).values(
        uniqueIds.map((userId) => ({
          tenantId: input.tenantId,
          teamId: created.id,
          userId,
          createdAt: input.now,
          createdBy: input.actorId,
        })),
      );
    }

    return created.id;
  }

  public async update(input: {
    readonly tenantId: string;
    readonly teamId: string;
    readonly name: string;
    readonly description: string;
    readonly version: number;
    readonly actorId: string;
    readonly now: Date;
  }): Promise<boolean> {
    const updated = await this.txHost.db
      .update(teams)
      .set({
        name: input.name,
        description: input.description,
        updatedAt: input.now,
        updatedBy: input.actorId,
        version: input.version + 1,
      })
      .where(and(eq(teams.tenantId, input.tenantId), eq(teams.id, input.teamId), eq(teams.version, input.version)))
      .returning({ id: teams.id });
    return updated.length > 0;
  }

  public async addMember(input: {
    readonly tenantId: string;
    readonly teamId: string;
    readonly userId: string;
    readonly actorId: string;
    readonly now: Date;
  }): Promise<void> {
    await this.txHost.db.insert(teamMembers).values({
      tenantId: input.tenantId,
      teamId: input.teamId,
      userId: input.userId,
      createdAt: input.now,
      createdBy: input.actorId,
    });
  }

  public async removeMember(tenantId: string, teamId: string, userId: string): Promise<boolean> {
    const deleted = await this.txHost.db
      .delete(teamMembers)
      .where(and(eq(teamMembers.tenantId, tenantId), eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId)))
      .returning({ userId: teamMembers.userId });
    return deleted.length > 0;
  }

  public async delete(tenantId: string, teamId: string): Promise<boolean> {
    const deleted = await this.txHost.db
      .delete(teams)
      .where(and(eq(teams.tenantId, tenantId), eq(teams.id, teamId)))
      .returning({ id: teams.id });
    return deleted.length > 0;
  }

  private async hydrateTeams(
    tenantId: string,
    rows: readonly {
      id: string;
      name: string;
      description: string;
      version: number;
      createdAt: Date;
      updatedAt: Date;
    }[],
  ): Promise<TeamRecord[]> {
    const teamIds = rows.map((row) => row.id);
    const [memberRows, productCounts] = await Promise.all([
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
        .select({ teamId: products.teamId, total: count() })
        .from(products)
        .where(and(eq(products.tenantId, tenantId), inArray(products.teamId, teamIds)))
        .groupBy(products.teamId),
    ]);

    const membersByTeam = new Map<string, TeamMemberRecord[]>();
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

    const productCountMap = new Map<string, number>();
    for (const item of productCounts) {
      productCountMap.set(item.teamId, item.total);
    }

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      members: membersByTeam.get(row.id) ?? [],
      productCount: productCountMap.get(row.id) ?? 0,
      version: row.version,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  }
}
