import type { ProductStatus } from '@teamloop/contracts';
import type { Logger } from 'pino';

import type { TxHost } from '../../common/db/tx-host.js';
import { ConcurrentModificationException, ResourceNotFoundException } from '../../common/exception/api-exception.js';
import type { Actor } from '../../common/security/actor.js';
import { Clock } from '../../common/time/clock.js';
import { ProductError } from './product.errors.js';
import type { ProductRecord, ProductRepo } from './product.repo.js';

const PG_UNIQUE_VIOLATION = '23505';

const isUniqueViolation = (err: unknown): boolean => {
  if (!err || typeof err !== 'object') {
    return false;
  }
  const pgErr = err as { code?: string; cause?: { code?: string } };
  return pgErr.code === PG_UNIQUE_VIOLATION || pgErr.cause?.code === PG_UNIQUE_VIOLATION;
};

/** CORE-21 & DATA-17: Product lifecycle management linked to workspace teams. */
export class ProductService {
  private readonly log: Logger;

  constructor(
    private readonly repo: ProductRepo,
    private readonly txHost: TxHost,
    logger: Logger,
  ) {
    this.log = logger.child({ context: ProductService.name });
  }

  public async list(tenantId: string, actor: Actor): Promise<ProductRecord[]> {
    return this.txHost.run(tenantId, () => this.repo.findAllForActor(tenantId, actor));
  }

  public async getById(tenantId: string, productId: string): Promise<ProductRecord> {
    const product = await this.txHost.run(tenantId, () => this.repo.findById(tenantId, productId));
    if (!product) {
      throw new ResourceNotFoundException();
    }
    return product;
  }

  public async create(
    tenantId: string,
    command: {
      readonly code: string;
      readonly name: string;
      readonly description: string;
      readonly status: ProductStatus;
      readonly teamId: string;
    },
    actor: Actor,
  ): Promise<ProductRecord> {
    const now = Clock.now();
    try {
      const created = await this.txHost.run(tenantId, async () => {
        const teamExists = await this.repo.existsTeam(tenantId, command.teamId);
        if (!teamExists) {
          throw ProductError.teamNotFound();
        }
        const productId = await this.repo.create({
          tenantId,
          code: command.code,
          name: command.name,
          description: command.description,
          status: command.status,
          teamId: command.teamId,
          actorId: actor.userId,
          now,
        });
        const record = await this.repo.findById(tenantId, productId);
        if (!record) {
          throw new ResourceNotFoundException();
        }
        return record;
      });
      this.log.info({ tenantId, productId: created.id, actorId: actor.userId }, 'Product created');
      return created;
    } catch (err: unknown) {
      if (isUniqueViolation(err)) {
        throw ProductError.codeTaken(command.code);
      }
      throw err;
    }
  }

  public async update(
    tenantId: string,
    productId: string,
    command: {
      readonly name?: string;
      readonly description?: string;
      readonly status?: ProductStatus;
      readonly teamId?: string;
      readonly version: number;
    },
    actor: Actor,
  ): Promise<ProductRecord> {
    const now = Clock.now();
    return this.txHost.run(tenantId, async () => {
      const current = await this.repo.findById(tenantId, productId);
      if (!current) {
        throw new ResourceNotFoundException();
      }
      const nextName = command.name ?? current.name;
      const nextDescription = command.description ?? current.description;
      const nextStatus = command.status ?? current.status;
      const nextTeamId = command.teamId ?? current.teamId;

      if (
        nextName === current.name &&
        nextDescription === current.description &&
        nextStatus === current.status &&
        nextTeamId === current.teamId
      ) {
        return current;
      }

      if (nextTeamId !== current.teamId) {
        const teamExists = await this.repo.existsTeam(tenantId, nextTeamId);
        if (!teamExists) {
          throw ProductError.teamNotFound();
        }
      }

      const updated = await this.repo.update({
        tenantId,
        productId,
        name: nextName,
        description: nextDescription,
        status: nextStatus,
        teamId: nextTeamId,
        version: command.version,
        actorId: actor.userId,
        now,
      });
      if (!updated) {
        throw new ConcurrentModificationException();
      }

      const fresh = await this.repo.findById(tenantId, productId);
      if (!fresh) {
        throw new ResourceNotFoundException();
      }
      return fresh;
    });
  }

  public async remove(tenantId: string, productId: string, actor: Actor): Promise<void> {
    await this.txHost.run(tenantId, async () => {
      const deleted = await this.repo.delete(tenantId, productId);
      if (!deleted) {
        throw new ResourceNotFoundException();
      }
    });
    this.log.info({ tenantId, productId, actorId: actor.userId }, 'Product deleted');
  }
}
