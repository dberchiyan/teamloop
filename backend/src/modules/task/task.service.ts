import { TASK_LIMITS, type TaskPriority, type TaskStatus } from '@teamloop/contracts';
import type { Logger } from 'pino';

import type { TxHost } from '../../common/db/tx-host.js';
import { ConcurrentModificationException, ResourceNotFoundException } from '../../common/exception/api-exception.js';
import type { Actor } from '../../common/security/actor.js';
import { Clock } from '../../common/time/clock.js';
import { TaskError } from './task.errors.js';
import { diffPositionUpdates, reorderColumnIds } from './task.position.js';
import type { TaskFilter, TaskRecord, TaskRepo } from './task.repo.js';

/** CORE-21 & DATA-17: Product Kanban board task creation, updates, reordering, and deletion. */
export class TaskService {
  private readonly log: Logger;

  constructor(
    private readonly repo: TaskRepo,
    private readonly txHost: TxHost,
    logger: Logger,
  ) {
    this.log = logger.child({ context: TaskService.name });
  }

  public async list(tenantId: string, productId: string, filter: TaskFilter): Promise<TaskRecord[]> {
    return this.txHost.run(tenantId, () => this.repo.findAllByProduct(tenantId, productId, filter));
  }

  public async getById(tenantId: string, productId: string, taskId: string): Promise<TaskRecord> {
    const task = await this.txHost.run(tenantId, () => this.repo.findById(tenantId, productId, taskId));
    if (!task) {
      throw new ResourceNotFoundException();
    }
    return task;
  }

  public async create(
    tenantId: string,
    productId: string,
    command: {
      readonly title: string;
      readonly description: string;
      readonly status: TaskStatus;
      readonly priority: TaskPriority;
      readonly assigneeId: string | null;
      readonly dueOn: string | null;
    },
    actor: Actor,
  ): Promise<TaskRecord> {
    const now = Clock.now();

    const created = await this.txHost.run(tenantId, async () => {
      const existingCount = await this.repo.countByProduct(tenantId, productId);
      if (existingCount >= TASK_LIMITS.MAX_BOARD_TASKS) {
        throw TaskError.boardLimitReached();
      }

      const allocated = await this.repo.allocateTaskNumber(tenantId, productId);
      if (!allocated) {
        throw new ResourceNotFoundException();
      }

      if (command.assigneeId !== null) {
        const isOnTeam = await this.repo.isMemberOfTeam(tenantId, allocated.teamId, command.assigneeId);
        if (!isOnTeam) {
          throw TaskError.assigneeNotInTeam();
        }
      }

      const columnTasks = await this.repo.findColumnOrder(tenantId, productId, command.status);
      const nextPosition = columnTasks.length;

      const taskId = await this.repo.create({
        tenantId,
        productId,
        number: allocated.number,
        title: command.title,
        description: command.description,
        status: command.status,
        priority: command.priority,
        position: nextPosition,
        assigneeId: command.assigneeId,
        dueOn: command.dueOn,
        actorId: actor.userId,
        now,
      });

      const record = await this.repo.findById(tenantId, productId, taskId);
      if (!record) {
        throw new ResourceNotFoundException();
      }
      return record;
    });

    this.log.info({ tenantId, productId, taskId: created.id, actorId: actor.userId }, 'Task created');
    return created;
  }

  public async update(
    tenantId: string,
    productId: string,
    taskId: string,
    command: {
      readonly title?: string;
      readonly description?: string;
      readonly status?: TaskStatus;
      readonly priority?: TaskPriority;
      readonly position?: number;
      readonly assigneeId?: string | null;
      readonly dueOn?: string | null;
      readonly version: number;
    },
    actor: Actor,
  ): Promise<TaskRecord> {
    const now = Clock.now();

    return this.txHost.run(tenantId, async () => {
      const current = await this.repo.findById(tenantId, productId, taskId);
      if (!current) {
        throw new ResourceNotFoundException();
      }

      const nextTitle = command.title ?? current.title;
      const nextDescription = command.description ?? current.description;
      const nextStatus = command.status ?? current.status;
      const nextPriority = command.priority ?? current.priority;
      const nextAssigneeId = command.assigneeId !== undefined ? command.assigneeId : (current.assignee?.id ?? null);
      const nextDueOn = command.dueOn !== undefined ? command.dueOn : current.dueOn;
      const isColumnChanged = nextStatus !== current.status;
      const isPositionRequested =
        command.position !== undefined && (isColumnChanged || command.position !== current.position);

      if (
        nextTitle === current.title &&
        nextDescription === current.description &&
        nextStatus === current.status &&
        nextPriority === current.priority &&
        nextAssigneeId === (current.assignee?.id ?? null) &&
        nextDueOn === current.dueOn &&
        !isPositionRequested
      ) {
        return current;
      }

      if (nextAssigneeId !== null && nextAssigneeId !== (current.assignee?.id ?? null)) {
        const teamId = await this.repo.findProductTeamId(tenantId, productId);
        if (!teamId) {
          throw new ResourceNotFoundException();
        }
        const isOnTeam = await this.repo.isMemberOfTeam(tenantId, teamId, nextAssigneeId);
        if (!isOnTeam) {
          throw TaskError.assigneeNotInTeam();
        }
      }

      let targetPosition = current.position;
      let targetSiblingUpdates: readonly { readonly id: string; readonly position: number }[] = [];
      let sourceSiblingUpdates: readonly { readonly id: string; readonly position: number }[] = [];

      if (isColumnChanged || isPositionRequested) {
        const destColumn = await this.repo.findColumnOrder(tenantId, productId, nextStatus);
        const destMap = new Map(destColumn.map((item) => [item.id, item.position]));
        const requestedIndex = command.position ?? destColumn.length;
        const reorderedDest = reorderColumnIds(
          destColumn.map((item) => item.id),
          taskId,
          requestedIndex,
        );
        targetPosition = reorderedDest.indexOf(taskId);
        targetSiblingUpdates = diffPositionUpdates(destMap, reorderedDest).filter((u) => u.id !== taskId);

        if (isColumnChanged) {
          const sourceColumn = await this.repo.findColumnOrder(tenantId, productId, current.status);
          const sourceMap = new Map(sourceColumn.map((item) => [item.id, item.position]));
          const compactedSource = sourceColumn.map((item) => item.id).filter((id) => id !== taskId);
          sourceSiblingUpdates = diffPositionUpdates(sourceMap, compactedSource);
        }
      }

      const updated = await this.repo.update({
        tenantId,
        productId,
        taskId,
        title: nextTitle,
        description: nextDescription,
        status: nextStatus,
        priority: nextPriority,
        position: targetPosition,
        assigneeId: nextAssigneeId,
        dueOn: nextDueOn,
        version: command.version,
        actorId: actor.userId,
        now,
      });

      if (!updated) {
        throw new ConcurrentModificationException();
      }

      const siblingUpdates = [...sourceSiblingUpdates, ...targetSiblingUpdates];
      if (siblingUpdates.length > 0) {
        await this.repo.applyPositionUpdates(tenantId, productId, siblingUpdates);
      }

      const fresh = await this.repo.findById(tenantId, productId, taskId);
      if (!fresh) {
        throw new ResourceNotFoundException();
      }
      return fresh;
    });
  }

  public async remove(tenantId: string, productId: string, taskId: string, actor: Actor): Promise<void> {
    await this.txHost.run(tenantId, async () => {
      const current = await this.repo.findById(tenantId, productId, taskId);
      if (!current) {
        throw new ResourceNotFoundException();
      }
      await this.repo.delete(tenantId, productId, taskId);
      const remaining = await this.repo.findColumnOrder(tenantId, productId, current.status);
      const currentMap = new Map(remaining.map((item) => [item.id, item.position]));
      const updates = diffPositionUpdates(
        currentMap,
        remaining.map((item) => item.id),
      );
      if (updates.length > 0) {
        await this.repo.applyPositionUpdates(tenantId, productId, updates);
      }
    });
    this.log.info({ tenantId, productId, taskId, actorId: actor.userId }, 'Task deleted');
  }
}
