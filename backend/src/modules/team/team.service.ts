import type { Logger } from 'pino';

import type { TxHost } from '../../common/db/tx-host.js';
import { ConcurrentModificationException, ResourceNotFoundException } from '../../common/exception/api-exception.js';
import type { Actor } from '../../common/security/actor.js';
import { Clock } from '../../common/time/clock.js';
import { TeamError } from './team.errors.js';
import type { TeamRecord, TeamRepo } from './team.repo.js';

const PG_UNIQUE_VIOLATION = '23505';

const isUniqueViolation = (err: unknown): boolean => {
  if (!err || typeof err !== 'object') {
    return false;
  }
  const pgErr = err as { code?: string; cause?: { code?: string } };
  return pgErr.code === PG_UNIQUE_VIOLATION || pgErr.cause?.code === PG_UNIQUE_VIOLATION;
};

/** CORE-21 & DATA-17: Team lifecycle and membership orchestration. */
export class TeamService {
  private readonly log: Logger;

  constructor(
    private readonly repo: TeamRepo,
    private readonly txHost: TxHost,
    logger: Logger,
  ) {
    this.log = logger.child({ context: TeamService.name });
  }

  public async list(tenantId: string): Promise<TeamRecord[]> {
    return this.txHost.run(tenantId, () => this.repo.findAll(tenantId));
  }

  public async getById(tenantId: string, teamId: string): Promise<TeamRecord> {
    const team = await this.txHost.run(tenantId, () => this.repo.findById(tenantId, teamId));
    if (!team) {
      throw new ResourceNotFoundException();
    }
    return team;
  }

  public async create(
    tenantId: string,
    command: {
      readonly name: string;
      readonly description: string;
      readonly memberIds: readonly string[];
    },
    actor: Actor,
  ): Promise<TeamRecord> {
    const now = Clock.now();
    const uniqueMemberIds = [...new Set(command.memberIds)];

    try {
      const created = await this.txHost.run(tenantId, async () => {
        if (uniqueMemberIds.length > 0) {
          const validCount = await this.repo.countTenantUsersByIds(tenantId, uniqueMemberIds);
          if (validCount !== uniqueMemberIds.length) {
            throw TeamError.memberNotFound();
          }
        }
        const teamId = await this.repo.create({
          tenantId,
          name: command.name,
          description: command.description,
          memberIds: uniqueMemberIds,
          actorId: actor.userId,
          now,
        });
        const record = await this.repo.findById(tenantId, teamId);
        if (!record) {
          throw new ResourceNotFoundException();
        }
        return record;
      });
      this.log.info({ tenantId, teamId: created.id, actorId: actor.userId }, 'Team created');
      return created;
    } catch (err: unknown) {
      if (isUniqueViolation(err)) {
        throw TeamError.nameTaken();
      }
      throw err;
    }
  }

  public async update(
    tenantId: string,
    teamId: string,
    command: {
      readonly name?: string;
      readonly description?: string;
      readonly version: number;
    },
    actor: Actor,
  ): Promise<TeamRecord> {
    const now = Clock.now();
    try {
      return await this.txHost.run(tenantId, async () => {
        const current = await this.repo.findById(tenantId, teamId);
        if (!current) {
          throw new ResourceNotFoundException();
        }
        const nextName = command.name ?? current.name;
        const nextDescription = command.description ?? current.description;
        if (nextName === current.name && nextDescription === current.description) {
          return current;
        }
        const updated = await this.repo.update({
          tenantId,
          teamId,
          name: nextName,
          description: nextDescription,
          version: command.version,
          actorId: actor.userId,
          now,
        });
        if (!updated) {
          throw new ConcurrentModificationException();
        }
        const fresh = await this.repo.findById(tenantId, teamId);
        if (!fresh) {
          throw new ResourceNotFoundException();
        }
        return fresh;
      });
    } catch (err: unknown) {
      if (isUniqueViolation(err)) {
        throw TeamError.nameTaken();
      }
      throw err;
    }
  }

  public async addMember(tenantId: string, teamId: string, memberId: string, actor: Actor): Promise<TeamRecord> {
    const now = Clock.now();
    try {
      return await this.txHost.run(tenantId, async () => {
        const validCount = await this.repo.countTenantUsersByIds(tenantId, [memberId]);
        if (validCount === 0) {
          throw TeamError.memberNotFound();
        }
        await this.repo.addMember({ tenantId, teamId, userId: memberId, actorId: actor.userId, now });
        const fresh = await this.repo.findById(tenantId, teamId);
        if (!fresh) {
          throw new ResourceNotFoundException();
        }
        return fresh;
      });
    } catch (err: unknown) {
      if (isUniqueViolation(err)) {
        throw TeamError.memberAlreadyInTeam();
      }
      throw err;
    }
  }

  public async removeMember(tenantId: string, teamId: string, memberId: string, actor: Actor): Promise<void> {
    await this.txHost.run(tenantId, async () => {
      const removed = await this.repo.removeMember(tenantId, teamId, memberId);
      if (!removed) {
        throw new ResourceNotFoundException();
      }
    });
    this.log.info({ tenantId, teamId, memberId, actorId: actor.userId }, 'Team member removed');
  }

  public async remove(tenantId: string, teamId: string, actor: Actor): Promise<void> {
    await this.txHost.run(tenantId, async () => {
      const linked = await this.repo.countLinkedProducts(tenantId, teamId);
      if (linked > 0) {
        throw TeamError.hasProducts();
      }
      const deleted = await this.repo.delete(tenantId, teamId);
      if (!deleted) {
        throw new ResourceNotFoundException();
      }
    });
    this.log.info({ tenantId, teamId, actorId: actor.userId }, 'Team deleted');
  }
}
