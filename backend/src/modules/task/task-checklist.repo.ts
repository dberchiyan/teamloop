import { TASK_LIMITS } from '@teamloop/contracts';
import { and, asc, count, eq, sql } from 'drizzle-orm';

import type { TxHost } from '#common/db/tx-host.js';
import { taskChecklistItems } from '#db/schema/task.schema.js';

export interface TaskChecklistItemRecord {
  readonly id: string;
  readonly taskId: string;
  readonly title: string;
  readonly isCompleted: boolean;
  readonly position: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** CORE-22 & DATA-1..5: Tenant-scoped repository for task checklist / subtask items. */
export class TaskChecklistRepo {
  constructor(private readonly txHost: TxHost) {}

  public async findByTask(tenantId: string, taskId: string): Promise<TaskChecklistItemRecord[]> {
    return this.txHost.db
      .select({
        id: taskChecklistItems.id,
        taskId: taskChecklistItems.taskId,
        title: taskChecklistItems.title,
        isCompleted: taskChecklistItems.isCompleted,
        position: taskChecklistItems.position,
        createdAt: taskChecklistItems.createdAt,
        updatedAt: taskChecklistItems.updatedAt,
      })
      .from(taskChecklistItems)
      .where(and(eq(taskChecklistItems.tenantId, tenantId), eq(taskChecklistItems.taskId, taskId)))
      .orderBy(asc(taskChecklistItems.position), asc(taskChecklistItems.createdAt))
      .limit(TASK_LIMITS.MAX_CHECKLIST_ITEMS_PER_TASK);
  }

  public async findById(
    tenantId: string,
    taskId: string,
    itemId: string,
  ): Promise<TaskChecklistItemRecord | undefined> {
    const [row] = await this.txHost.db
      .select({
        id: taskChecklistItems.id,
        taskId: taskChecklistItems.taskId,
        title: taskChecklistItems.title,
        isCompleted: taskChecklistItems.isCompleted,
        position: taskChecklistItems.position,
        createdAt: taskChecklistItems.createdAt,
        updatedAt: taskChecklistItems.updatedAt,
      })
      .from(taskChecklistItems)
      .where(
        and(
          eq(taskChecklistItems.tenantId, tenantId),
          eq(taskChecklistItems.taskId, taskId),
          eq(taskChecklistItems.id, itemId),
        ),
      )
      .limit(1);
    return row;
  }

  public async countByTask(tenantId: string, taskId: string): Promise<number> {
    const [row] = await this.txHost.db
      .select({ total: count() })
      .from(taskChecklistItems)
      .where(and(eq(taskChecklistItems.tenantId, tenantId), eq(taskChecklistItems.taskId, taskId)));
    return row?.total ?? 0;
  }

  public async nextPosition(tenantId: string, taskId: string): Promise<number> {
    const [row] = await this.txHost.db
      .select({ next: sql<number>`COALESCE(MAX(${taskChecklistItems.position}) + 1, 0)::int` })
      .from(taskChecklistItems)
      .where(and(eq(taskChecklistItems.tenantId, tenantId), eq(taskChecklistItems.taskId, taskId)));
    return row?.next ?? 0;
  }

  public async create(input: {
    readonly tenantId: string;
    readonly taskId: string;
    readonly title: string;
    readonly position: number;
    readonly actorId: string;
    readonly now: Date;
  }): Promise<string> {
    const [row] = await this.txHost.db
      .insert(taskChecklistItems)
      .values({
        tenantId: input.tenantId,
        taskId: input.taskId,
        title: input.title,
        isCompleted: false,
        position: input.position,
        createdBy: input.actorId,
        createdAt: input.now,
        updatedAt: input.now,
      })
      .returning({ id: taskChecklistItems.id });

    if (!row) {
      throw new Error('Failed to create task checklist item.');
    }
    return row.id;
  }

  public async update(input: {
    readonly tenantId: string;
    readonly taskId: string;
    readonly itemId: string;
    readonly title: string;
    readonly isCompleted: boolean;
    readonly now: Date;
  }): Promise<boolean> {
    const updated = await this.txHost.db
      .update(taskChecklistItems)
      .set({
        title: input.title,
        isCompleted: input.isCompleted,
        updatedAt: input.now,
      })
      .where(
        and(
          eq(taskChecklistItems.tenantId, input.tenantId),
          eq(taskChecklistItems.taskId, input.taskId),
          eq(taskChecklistItems.id, input.itemId),
        ),
      )
      .returning({ id: taskChecklistItems.id });
    return updated.length > 0;
  }

  public async delete(tenantId: string, taskId: string, itemId: string): Promise<boolean> {
    const deleted = await this.txHost.db
      .delete(taskChecklistItems)
      .where(
        and(
          eq(taskChecklistItems.tenantId, tenantId),
          eq(taskChecklistItems.taskId, taskId),
          eq(taskChecklistItems.id, itemId),
        ),
      )
      .returning({ id: taskChecklistItems.id });
    return deleted.length > 0;
  }
}
