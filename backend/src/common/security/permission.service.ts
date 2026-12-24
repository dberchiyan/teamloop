import { and, count, eq } from 'drizzle-orm';

import { users } from '#db/schema/auth.schema.js';
import { products } from '#db/schema/product.schema.js';
import { taskChecklistItems, taskComments, tasks } from '#db/schema/task.schema.js';
import { teamMembers, teams } from '#db/schema/team.schema.js';

import type { TxHost } from '../db/tx-host.js';

/** SEC-4: Centralised tenant-scoped ownership & membership checks used by route policies. */
export class PermissionService {
  constructor(private readonly txHost: TxHost) {}

  public async isTenantMember(tenantId: string, memberId: string): Promise<boolean> {
    return this.txHost.run(tenantId, async () => {
      const [row] = await this.txHost.db
        .select({ total: count() })
        .from(users)
        .where(and(eq(users.tenantId, tenantId), eq(users.id, memberId)));
      return (row?.total ?? 0) > 0;
    });
  }

  public async isTenantTeam(tenantId: string, teamId: string): Promise<boolean> {
    return this.txHost.run(tenantId, async () => {
      const [row] = await this.txHost.db
        .select({ total: count() })
        .from(teams)
        .where(and(eq(teams.tenantId, tenantId), eq(teams.id, teamId)));
      return (row?.total ?? 0) > 0;
    });
  }

  public async isTenantProduct(tenantId: string, productId: string): Promise<boolean> {
    return this.txHost.run(tenantId, async () => {
      const [row] = await this.txHost.db
        .select({ total: count() })
        .from(products)
        .where(and(eq(products.tenantId, tenantId), eq(products.id, productId)));
      return (row?.total ?? 0) > 0;
    });
  }

  public async isUserOnProductTeam(tenantId: string, productId: string, userId: string): Promise<boolean> {
    return this.txHost.run(tenantId, async () => {
      const [row] = await this.txHost.db
        .select({ total: count() })
        .from(products)
        .innerJoin(
          teamMembers,
          and(
            eq(teamMembers.tenantId, products.tenantId),
            eq(teamMembers.teamId, products.teamId),
            eq(teamMembers.userId, userId),
          ),
        )
        .where(and(eq(products.tenantId, tenantId), eq(products.id, productId)));
      return (row?.total ?? 0) > 0;
    });
  }

  public async isTenantProductTask(tenantId: string, productId: string, taskId: string): Promise<boolean> {
    return this.txHost.run(tenantId, async () => {
      const [row] = await this.txHost.db
        .select({ total: count() })
        .from(tasks)
        .where(and(eq(tasks.tenantId, tenantId), eq(tasks.productId, productId), eq(tasks.id, taskId)));
      return (row?.total ?? 0) > 0;
    });
  }

  public async isOwnTask(tenantId: string, productId: string, taskId: string, userId: string): Promise<boolean> {
    return this.txHost.run(tenantId, async () => {
      const [row] = await this.txHost.db
        .select({ total: count() })
        .from(tasks)
        .where(
          and(
            eq(tasks.tenantId, tenantId),
            eq(tasks.productId, productId),
            eq(tasks.id, taskId),
            eq(tasks.createdBy, userId),
          ),
        );
      return (row?.total ?? 0) > 0;
    });
  }

  public async isTenantTaskComment(
    tenantId: string,
    productId: string,
    taskId: string,
    commentId: string,
  ): Promise<boolean> {
    return this.txHost.run(tenantId, async () => {
      const [row] = await this.txHost.db
        .select({ total: count() })
        .from(taskComments)
        .innerJoin(
          tasks,
          and(
            eq(tasks.tenantId, taskComments.tenantId),
            eq(tasks.id, taskComments.taskId),
            eq(tasks.productId, productId),
          ),
        )
        .where(
          and(eq(taskComments.tenantId, tenantId), eq(taskComments.taskId, taskId), eq(taskComments.id, commentId)),
        );
      return (row?.total ?? 0) > 0;
    });
  }

  public async isOwnTaskComment(
    tenantId: string,
    productId: string,
    taskId: string,
    commentId: string,
    userId: string,
  ): Promise<boolean> {
    return this.txHost.run(tenantId, async () => {
      const [row] = await this.txHost.db
        .select({ total: count() })
        .from(taskComments)
        .innerJoin(
          tasks,
          and(
            eq(tasks.tenantId, taskComments.tenantId),
            eq(tasks.id, taskComments.taskId),
            eq(tasks.productId, productId),
          ),
        )
        .where(
          and(
            eq(taskComments.tenantId, tenantId),
            eq(taskComments.taskId, taskId),
            eq(taskComments.id, commentId),
            eq(taskComments.authorId, userId),
          ),
        );
      return (row?.total ?? 0) > 0;
    });
  }

  public async isTenantTaskChecklistItem(
    tenantId: string,
    productId: string,
    taskId: string,
    itemId: string,
  ): Promise<boolean> {
    return this.txHost.run(tenantId, async () => {
      const [row] = await this.txHost.db
        .select({ total: count() })
        .from(taskChecklistItems)
        .innerJoin(
          tasks,
          and(
            eq(tasks.tenantId, taskChecklistItems.tenantId),
            eq(tasks.id, taskChecklistItems.taskId),
            eq(tasks.productId, productId),
          ),
        )
        .where(
          and(
            eq(taskChecklistItems.tenantId, tenantId),
            eq(taskChecklistItems.taskId, taskId),
            eq(taskChecklistItems.id, itemId),
          ),
        );
      return (row?.total ?? 0) > 0;
    });
  }
}
