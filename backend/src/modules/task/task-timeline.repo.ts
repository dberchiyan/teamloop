import { TASK_LIMITS, type TaskActivityAction, TaskActivityActionSchema, UserRoleSchema } from '@teamloop/contracts';
import { and, asc, count, desc, eq } from 'drizzle-orm';

import type { TxHost } from '#common/db/tx-host.js';
import { users } from '#db/schema/auth.schema.js';
import { taskActivities, taskComments } from '#db/schema/task.schema.js';

import type { TaskAssigneeRecord } from './task.record.js';
import type { PendingTaskActivity } from './task-activity.diff.js';

export interface TaskCommentRecord {
  readonly id: string;
  readonly taskId: string;
  readonly body: string;
  readonly author: TaskAssigneeRecord | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface TaskActivityRecord {
  readonly id: string;
  readonly taskId: string;
  readonly action: TaskActivityAction;
  readonly actor: TaskAssigneeRecord | null;
  readonly fromValue: string | null;
  readonly toValue: string | null;
  readonly createdAt: Date;
}

const mapActor = (id: string | null, fullName: string | null, role: string | null): TaskAssigneeRecord | null => {
  if (!id || !fullName || !role) {
    return null;
  }
  return { id, fullName, role: UserRoleSchema.parse(role) };
};

/** CORE-22 & DATA-1..5: Tenant-scoped repository for task comments and activity timeline entries. */
export class TaskTimelineRepo {
  constructor(private readonly txHost: TxHost) {}

  public async findCommentsByTask(tenantId: string, taskId: string): Promise<TaskCommentRecord[]> {
    const rows = await this.txHost.db
      .select({
        id: taskComments.id,
        taskId: taskComments.taskId,
        body: taskComments.body,
        authorId: users.id,
        authorFullName: users.fullName,
        authorRole: users.role,
        createdAt: taskComments.createdAt,
        updatedAt: taskComments.updatedAt,
      })
      .from(taskComments)
      .leftJoin(users, and(eq(users.tenantId, taskComments.tenantId), eq(users.id, taskComments.authorId)))
      .where(and(eq(taskComments.tenantId, tenantId), eq(taskComments.taskId, taskId)))
      .orderBy(asc(taskComments.createdAt))
      .limit(TASK_LIMITS.MAX_COMMENTS_PER_TASK);

    return rows.map((row) => ({
      id: row.id,
      taskId: row.taskId,
      body: row.body,
      author: mapActor(row.authorId, row.authorFullName, row.authorRole),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  }

  public async findCommentById(
    tenantId: string,
    taskId: string,
    commentId: string,
  ): Promise<TaskCommentRecord | undefined> {
    const [row] = await this.txHost.db
      .select({
        id: taskComments.id,
        taskId: taskComments.taskId,
        body: taskComments.body,
        authorId: users.id,
        authorFullName: users.fullName,
        authorRole: users.role,
        createdAt: taskComments.createdAt,
        updatedAt: taskComments.updatedAt,
      })
      .from(taskComments)
      .leftJoin(users, and(eq(users.tenantId, taskComments.tenantId), eq(users.id, taskComments.authorId)))
      .where(and(eq(taskComments.tenantId, tenantId), eq(taskComments.taskId, taskId), eq(taskComments.id, commentId)))
      .limit(1);

    if (!row) {
      return undefined;
    }
    return {
      id: row.id,
      taskId: row.taskId,
      body: row.body,
      author: mapActor(row.authorId, row.authorFullName, row.authorRole),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  public async countCommentsByTask(tenantId: string, taskId: string): Promise<number> {
    const [row] = await this.txHost.db
      .select({ total: count() })
      .from(taskComments)
      .where(and(eq(taskComments.tenantId, tenantId), eq(taskComments.taskId, taskId)));
    return row?.total ?? 0;
  }

  public async createComment(input: {
    readonly tenantId: string;
    readonly taskId: string;
    readonly authorId: string;
    readonly body: string;
    readonly now: Date;
  }): Promise<string> {
    const [row] = await this.txHost.db
      .insert(taskComments)
      .values({
        tenantId: input.tenantId,
        taskId: input.taskId,
        authorId: input.authorId,
        body: input.body,
        createdAt: input.now,
        updatedAt: input.now,
      })
      .returning({ id: taskComments.id });

    if (!row) {
      throw new Error('Failed to create task comment.');
    }
    return row.id;
  }

  public async deleteComment(tenantId: string, taskId: string, commentId: string): Promise<boolean> {
    const deleted = await this.txHost.db
      .delete(taskComments)
      .where(and(eq(taskComments.tenantId, tenantId), eq(taskComments.taskId, taskId), eq(taskComments.id, commentId)))
      .returning({ id: taskComments.id });
    return deleted.length > 0;
  }

  public async findActivitiesByTask(tenantId: string, taskId: string): Promise<TaskActivityRecord[]> {
    const rows = await this.txHost.db
      .select({
        id: taskActivities.id,
        taskId: taskActivities.taskId,
        action: taskActivities.action,
        actorId: users.id,
        actorFullName: users.fullName,
        actorRole: users.role,
        fromValue: taskActivities.fromValue,
        toValue: taskActivities.toValue,
        createdAt: taskActivities.createdAt,
      })
      .from(taskActivities)
      .leftJoin(users, and(eq(users.tenantId, taskActivities.tenantId), eq(users.id, taskActivities.actorId)))
      .where(and(eq(taskActivities.tenantId, tenantId), eq(taskActivities.taskId, taskId)))
      .orderBy(desc(taskActivities.createdAt), desc(taskActivities.id))
      .limit(TASK_LIMITS.MAX_ACTIVITY_EVENTS);

    return rows.map((row) => ({
      id: row.id,
      taskId: row.taskId,
      action: TaskActivityActionSchema.parse(row.action),
      actor: mapActor(row.actorId, row.actorFullName, row.actorRole),
      fromValue: row.fromValue,
      toValue: row.toValue,
      createdAt: row.createdAt,
    }));
  }

  public async recordActivities(input: {
    readonly tenantId: string;
    readonly taskId: string;
    readonly actorId: string;
    readonly events: readonly PendingTaskActivity[];
    readonly now: Date;
  }): Promise<void> {
    if (input.events.length === 0) {
      return;
    }
    await this.txHost.db.insert(taskActivities).values(
      input.events.map((event) => ({
        tenantId: input.tenantId,
        taskId: input.taskId,
        actorId: input.actorId,
        action: event.action,
        fromValue: event.fromValue,
        toValue: event.toValue,
        createdAt: input.now,
      })),
    );
  }
}
