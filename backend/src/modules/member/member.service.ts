import { USER_ROLES, type UserRole } from '@teamloop/contracts';
import type { Logger } from 'pino';

import type { TxHost } from '../../common/db/tx-host.js';
import { ConcurrentModificationException, ResourceNotFoundException } from '../../common/exception/api-exception.js';
import type { Actor } from '../../common/security/actor.js';
import type { PasswordHasher } from '../../common/security/password-hasher.js';
import { Clock } from '../../common/time/clock.js';
import type { AuthService } from '../auth/auth.service.js';
import { MemberError } from './member.errors.js';
import type { MemberFilter, MemberRecord, MemberRepo } from './member.repo.js';

const PG_UNIQUE_VIOLATION = '23505';

const isUniqueViolation = (err: unknown): boolean => {
  if (!err || typeof err !== 'object') {
    return false;
  }
  const pgErr = err as { code?: string; cause?: { code?: string } };
  return pgErr.code === PG_UNIQUE_VIOLATION || pgErr.cause?.code === PG_UNIQUE_VIOLATION;
};

/** CORE-21 & DATA-17: Workspace member management with role guards and session revocation. */
export class MemberService {
  private readonly log: Logger;

  constructor(
    private readonly repo: MemberRepo,
    private readonly txHost: TxHost,
    private readonly passwordHasher: PasswordHasher,
    private readonly authService: AuthService,
    logger: Logger,
  ) {
    this.log = logger.child({ context: MemberService.name });
  }

  public async list(
    tenantId: string,
    query: MemberFilter & { readonly page: number; readonly size: number },
  ): Promise<{ items: MemberRecord[]; total: number }> {
    const filter: MemberFilter = {
      ...(query.role !== undefined ? { role: query.role } : {}),
      ...(query.search !== undefined && query.search.length > 0 ? { search: query.search } : {}),
    };
    return this.txHost.run(tenantId, () => this.repo.findPage(tenantId, filter, query.page, query.size));
  }

  public async create(
    tenantId: string,
    command: {
      readonly fullName: string;
      readonly email: string;
      readonly password: string;
      readonly role: UserRole;
    },
    actor: Actor,
  ): Promise<MemberRecord> {
    // DATA-11: Hash password before opening DB transaction.
    const passwordHash = await this.passwordHasher.hash(command.password);
    const now = Clock.now();

    try {
      const created = await this.txHost.run(tenantId, () =>
        this.repo.create({
          tenantId,
          email: command.email,
          fullName: command.fullName,
          passwordHash,
          role: command.role,
          actorId: actor.userId,
          now,
        }),
      );
      this.log.info({ tenantId, memberId: created.id, actorId: actor.userId }, 'Member created');
      return created;
    } catch (err: unknown) {
      if (isUniqueViolation(err)) {
        throw MemberError.emailTaken();
      }
      throw err;
    }
  }

  public async update(
    tenantId: string,
    memberId: string,
    command: {
      readonly fullName?: string;
      readonly role?: UserRole;
      readonly isActive?: boolean;
      readonly version: number;
    },
    actor: Actor,
  ): Promise<MemberRecord> {
    const now = Clock.now();
    return this.txHost.run(tenantId, async () => {
      const current = await this.repo.findById(tenantId, memberId);
      if (!current) {
        throw new ResourceNotFoundException();
      }

      const nextFullName = command.fullName ?? current.fullName;
      const nextRole = command.role ?? current.role;
      const nextIsActive = command.isActive ?? current.isActive;

      if (nextFullName === current.fullName && nextRole === current.role && nextIsActive === current.isActive) {
        return current;
      }

      if (memberId === actor.userId && !nextIsActive) {
        throw MemberError.cannotDeactivateSelf();
      }

      const losesPmStatus =
        current.role === USER_ROLES.PROJECT_MANAGER &&
        current.isActive &&
        (nextRole !== USER_ROLES.PROJECT_MANAGER || !nextIsActive);

      if (losesPmStatus) {
        const pmCount = await this.repo.countActiveProjectManagers(tenantId);
        if (pmCount <= 1) {
          throw MemberError.lastProjectManager();
        }
      }

      const updated = await this.repo.update({
        tenantId,
        memberId,
        fullName: nextFullName,
        role: nextRole,
        isActive: nextIsActive,
        version: command.version,
        actorId: actor.userId,
        now,
      });

      if (!updated) {
        throw new ConcurrentModificationException();
      }

      // AUTH-3: Role change or deactivation revokes existing sessions in the same transaction.
      if (nextRole !== current.role || !nextIsActive) {
        await this.authService.revokeUserSessions(tenantId, memberId);
      }

      const fresh = await this.repo.findById(tenantId, memberId);
      if (!fresh) {
        throw new ResourceNotFoundException();
      }
      this.log.info({ tenantId, memberId, actorId: actor.userId }, 'Member updated');
      return fresh;
    });
  }

  public async remove(tenantId: string, memberId: string, actor: Actor): Promise<void> {
    if (memberId === actor.userId) {
      throw MemberError.cannotDeleteSelf();
    }

    await this.txHost.run(tenantId, async () => {
      const current = await this.repo.findById(tenantId, memberId);
      if (!current) {
        throw new ResourceNotFoundException();
      }
      if (current.role === USER_ROLES.PROJECT_MANAGER && current.isActive) {
        const pmCount = await this.repo.countActiveProjectManagers(tenantId);
        if (pmCount <= 1) {
          throw MemberError.lastProjectManager();
        }
      }
      await this.repo.delete(tenantId, memberId);
    });
    this.log.info({ tenantId, memberId, actorId: actor.userId }, 'Member removed');
  }
}
