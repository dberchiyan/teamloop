import { TASK_LIMITS } from '@teamloop/contracts';
import type { Logger } from 'pino';

import type { TxHost } from '#common/db/tx-host.js';
import { ResourceNotFoundException } from '#common/exception/api-exception.js';
import type { Actor } from '#common/security/actor.js';
import { Clock } from '#common/time/clock.js';

import { TaskError } from './task.errors.js';
import type { TaskRepo } from './task.repo.js';
import type { TaskChecklistItemRecord, TaskChecklistRepo } from './task-checklist.repo.js';

/** CORE-21: Task subtask / QA checklist CRUD service. */
export class TaskChecklistService {
  private readonly log: Logger;

  constructor(
    private readonly taskRepo: TaskRepo,
    private readonly checklistRepo: TaskChecklistRepo,
    private readonly txHost: TxHost,
    logger: Logger,
  ) {
    this.log = logger.child({ context: TaskChecklistService.name });
  }

  public async addItem(
    tenantId: string,
    productId: string,
    taskId: string,
    title: string,
    actor: Actor,
  ): Promise<TaskChecklistItemRecord> {
    const now = Clock.now();

    const created = await this.txHost.run(tenantId, async () => {
      const task = await this.taskRepo.findById(tenantId, productId, taskId);
      if (!task) {
        throw new ResourceNotFoundException();
      }
      const existingCount = await this.checklistRepo.countByTask(tenantId, taskId);
      if (existingCount >= TASK_LIMITS.MAX_CHECKLIST_ITEMS_PER_TASK) {
        throw TaskError.checklistLimitReached();
      }
      const position = await this.checklistRepo.nextPosition(tenantId, taskId);
      const itemId = await this.checklistRepo.create({
        tenantId,
        taskId,
        title,
        position,
        actorId: actor.userId,
        now,
      });
      const record = await this.checklistRepo.findById(tenantId, taskId, itemId);
      if (!record) {
        throw new ResourceNotFoundException();
      }
      return record;
    });

    this.log.info({ tenantId, productId, taskId, itemId: created.id, actorId: actor.userId }, 'Checklist item added');
    return created;
  }

  public async updateItem(
    tenantId: string,
    productId: string,
    taskId: string,
    itemId: string,
    command: { readonly title?: string; readonly isCompleted?: boolean },
    actor: Actor,
  ): Promise<TaskChecklistItemRecord> {
    const now = Clock.now();

    const updated = await this.txHost.run(tenantId, async () => {
      const task = await this.taskRepo.findById(tenantId, productId, taskId);
      if (!task) {
        throw new ResourceNotFoundException();
      }
      const current = await this.checklistRepo.findById(tenantId, taskId, itemId);
      if (!current) {
        throw new ResourceNotFoundException();
      }
      const nextTitle = command.title ?? current.title;
      const nextCompleted = command.isCompleted ?? current.isCompleted;
      if (nextTitle === current.title && nextCompleted === current.isCompleted) {
        return current;
      }
      const ok = await this.checklistRepo.update({
        tenantId,
        taskId,
        itemId,
        title: nextTitle,
        isCompleted: nextCompleted,
        now,
      });
      if (!ok) {
        throw new ResourceNotFoundException();
      }
      const fresh = await this.checklistRepo.findById(tenantId, taskId, itemId);
      if (!fresh) {
        throw new ResourceNotFoundException();
      }
      return fresh;
    });

    this.log.info({ tenantId, productId, taskId, itemId, actorId: actor.userId }, 'Checklist item updated');
    return updated;
  }

  public async deleteItem(
    tenantId: string,
    productId: string,
    taskId: string,
    itemId: string,
    actor: Actor,
  ): Promise<void> {
    await this.txHost.run(tenantId, async () => {
      const task = await this.taskRepo.findById(tenantId, productId, taskId);
      if (!task) {
        throw new ResourceNotFoundException();
      }
      const deleted = await this.checklistRepo.delete(tenantId, taskId, itemId);
      if (!deleted) {
        throw new ResourceNotFoundException();
      }
    });
    this.log.info({ tenantId, productId, taskId, itemId, actorId: actor.userId }, 'Checklist item deleted');
  }
}
