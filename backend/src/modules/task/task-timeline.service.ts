import { TASK_LIMITS, TASK_TYPES } from '@teamloop/contracts';
import type { Logger } from 'pino';

import type { TxHost } from '#common/db/tx-host.js';
import { ResourceNotFoundException } from '#common/exception/api-exception.js';
import type { Actor } from '#common/security/actor.js';
import { Clock } from '#common/time/clock.js';

import { TaskError } from './task.errors.js';
import type { TaskChildRecord, TaskRepo } from './task.repo.js';
import type { TaskChecklistItemRecord, TaskChecklistRepo } from './task-checklist.repo.js';
import type { TaskActivityRecord, TaskCommentRecord, TaskTimelineRepo } from './task-timeline.repo.js';

export interface TaskTimelineResult {
  readonly comments: readonly TaskCommentRecord[];
  readonly activities: readonly TaskActivityRecord[];
  readonly checklist: readonly TaskChecklistItemRecord[];
  readonly children: readonly TaskChildRecord[];
}

/** CORE-21: Task comments, activity timeline, and checklist read aggregation. */
export class TaskTimelineService {
  private readonly log: Logger;

  constructor(
    private readonly taskRepo: TaskRepo,
    private readonly timelineRepo: TaskTimelineRepo,
    private readonly checklistRepo: TaskChecklistRepo,
    private readonly txHost: TxHost,
    logger: Logger,
  ) {
    this.log = logger.child({ context: TaskTimelineService.name });
  }

  public async getTimeline(tenantId: string, productId: string, taskId: string): Promise<TaskTimelineResult> {
    return this.txHost.run(tenantId, async () => {
      const task = await this.taskRepo.findById(tenantId, productId, taskId);
      if (!task) {
        throw new ResourceNotFoundException();
      }
      const [comments, activities, checklist, children] = await Promise.all([
        this.timelineRepo.findCommentsByTask(tenantId, taskId),
        this.timelineRepo.findActivitiesByTask(tenantId, taskId),
        this.checklistRepo.findByTask(tenantId, taskId),
        task.type === TASK_TYPES.STORY
          ? this.taskRepo.findChildrenByParent(tenantId, productId, taskId)
          : Promise.resolve<TaskChildRecord[]>([]),
      ]);
      return { comments, activities, checklist, children };
    });
  }

  public async addComment(
    tenantId: string,
    productId: string,
    taskId: string,
    body: string,
    actor: Actor,
  ): Promise<TaskCommentRecord> {
    const now = Clock.now();

    const created = await this.txHost.run(tenantId, async () => {
      const task = await this.taskRepo.findById(tenantId, productId, taskId);
      if (!task) {
        throw new ResourceNotFoundException();
      }
      const count = await this.timelineRepo.countCommentsByTask(tenantId, taskId);
      if (count >= TASK_LIMITS.MAX_COMMENTS_PER_TASK) {
        throw TaskError.commentLimitReached();
      }
      const commentId = await this.timelineRepo.createComment({
        tenantId,
        taskId,
        authorId: actor.userId,
        body,
        now,
      });
      const record = await this.timelineRepo.findCommentById(tenantId, taskId, commentId);
      if (!record) {
        throw new ResourceNotFoundException();
      }
      return record;
    });

    this.log.info({ tenantId, productId, taskId, commentId: created.id, actorId: actor.userId }, 'Task comment added');
    return created;
  }

  public async deleteComment(
    tenantId: string,
    productId: string,
    taskId: string,
    commentId: string,
    actor: Actor,
  ): Promise<void> {
    await this.txHost.run(tenantId, async () => {
      const task = await this.taskRepo.findById(tenantId, productId, taskId);
      if (!task) {
        throw new ResourceNotFoundException();
      }
      const deleted = await this.timelineRepo.deleteComment(tenantId, taskId, commentId);
      if (!deleted) {
        throw new ResourceNotFoundException();
      }
    });
    this.log.info({ tenantId, productId, taskId, commentId, actorId: actor.userId }, 'Task comment deleted');
  }
}
