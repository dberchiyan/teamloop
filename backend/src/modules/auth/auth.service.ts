import { randomBytes } from 'node:crypto';

import { USER_ROLES, type UserRole } from '@teamloop/contracts';
import type { Logger } from 'pino';

import type { AppConfig } from '../../common/config/env.js';
import { getRequestContext } from '../../common/context/request-context.js';
import type { TxHost } from '../../common/db/tx-host.js';
import type { PasswordHasher } from '../../common/security/password-hasher.js';
import { limiterKey, RateLimitName, type RateLimitService } from '../../common/security/rate-limit.service.js';
import { generateSecureToken, sha256Hex } from '../../common/security/token-hash.js';
import { Clock } from '../../common/time/clock.js';
import { MS_PER_MINUTE } from '../../common/time/units.js';
import { AuthError } from './auth.errors.js';
import type { AuthRepo, SessionRecord } from './auth.repo.js';

const MAX_SESSIONS_PER_USER = 10;
const TOUCH_INTERVAL_MS = MS_PER_MINUTE;
const SLUG_SUFFIX_BYTES = 4;
const SLUG_BASE_MAX = 48;
const PG_UNIQUE_VIOLATION = '23505';

export interface AuthSessionResult {
  readonly user: {
    readonly id: string;
    readonly tenantId: string;
    readonly tenantName: string;
    readonly email: string;
    readonly fullName: string;
    readonly role: UserRole;
  };
  readonly sessionToken: string;
  readonly csrfToken: string;
  readonly idleTimeoutMinutes: number;
}

export interface ResolvedSession {
  readonly status: 'valid' | 'expired' | 'invalid';
  readonly session?: SessionRecord;
}

const buildTenantSlug = (name: string): string => {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_BASE_MAX);
  const suffix = randomBytes(SLUG_SUFFIX_BYTES).toString('hex');
  return `${base || 'workspace'}-${suffix}`;
};

const isUniqueViolation = (err: unknown): boolean => {
  if (!err || typeof err !== 'object') {
    return false;
  }
  const pgErr = err as { code?: string; cause?: { code?: string } };
  return pgErr.code === PG_UNIQUE_VIOLATION || pgErr.cause?.code === PG_UNIQUE_VIOLATION;
};

/** AUTH-1..6 & CORE-21: Workspace registration, password login, and revocable session lifecycle. */
export class AuthService {
  private readonly log: Logger;
  private readonly idleTimeoutMs: number;
  private readonly absoluteTimeoutMs: number;

  constructor(
    private readonly repo: AuthRepo,
    private readonly txHost: TxHost,
    private readonly passwordHasher: PasswordHasher,
    private readonly rateLimits: RateLimitService,
    private readonly config: AppConfig,
    logger: Logger,
  ) {
    this.log = logger.child({ context: AuthService.name });
    this.idleTimeoutMs = config.SESSION_IDLE_TIMEOUT_MINUTES * MS_PER_MINUTE;
    this.absoluteTimeoutMs = config.SESSION_ABSOLUTE_TIMEOUT_MINUTES * MS_PER_MINUTE;
  }

  public async register(command: {
    readonly workspaceName: string;
    readonly fullName: string;
    readonly email: string;
    readonly password: string;
  }): Promise<AuthSessionResult> {
    const reqCtx = getRequestContext();
    const ip = reqCtx?.ip ?? '';
    const userAgent = reqCtx?.userAgent ?? '';

    await this.rateLimits.consume(RateLimitName.REGISTER, limiterKey(ip, command.email));

    // CORE-34 & DATA-11: Hash password before opening DB transaction.
    const passwordHash = await this.passwordHasher.hash(command.password);
    const sessionToken = generateSecureToken();
    const csrfToken = generateSecureToken();
    const now = Clock.now();
    const expiresAt = new Date(now.getTime() + this.absoluteTimeoutMs);

    try {
      const created = await this.txHost.runSystem(async () => {
        const emailExists = await this.repo.existsByEmail(command.email);
        if (emailExists) {
          throw AuthError.emailTaken();
        }
        const tenant = await this.repo.createTenant(command.workspaceName, buildTenantSlug(command.workspaceName), now);
        const user = await this.repo.createInitialUser({
          tenantId: tenant.id,
          email: command.email,
          fullName: command.fullName,
          passwordHash,
          role: USER_ROLES.PROJECT_MANAGER,
          now,
        });
        await this.repo.createSession({
          tenantId: tenant.id,
          userId: user.id,
          tokenHash: sha256Hex(sessionToken),
          csrfTokenHash: sha256Hex(csrfToken),
          ip,
          userAgent,
          lastSeenAt: now,
          expiresAt,
        });
        return { tenant, user };
      });

      this.log.info({ tenantId: created.tenant.id, userId: created.user.id }, 'Workspace registered');
      return {
        user: {
          id: created.user.id,
          tenantId: created.tenant.id,
          tenantName: created.tenant.name,
          email: created.user.email,
          fullName: created.user.fullName,
          role: created.user.role,
        },
        sessionToken,
        csrfToken,
        idleTimeoutMinutes: this.config.SESSION_IDLE_TIMEOUT_MINUTES,
      };
    } catch (err: unknown) {
      if (isUniqueViolation(err)) {
        throw AuthError.emailTaken();
      }
      throw err;
    }
  }

  public async login(command: { readonly email: string; readonly password: string }): Promise<AuthSessionResult> {
    const reqCtx = getRequestContext();
    const ip = reqCtx?.ip ?? '';
    const userAgent = reqCtx?.userAgent ?? '';

    await this.rateLimits.consume(RateLimitName.LOGIN, limiterKey(ip, command.email));

    const user = await this.txHost.runSystem(() => this.repo.findUserByEmail(command.email));
    if (!user) {
      // AUTH-4: Constant-time dummy verify prevents email enumeration via timing.
      await this.passwordHasher.dummyVerify(command.password);
      throw AuthError.invalidCredentials();
    }

    const isMatch = await this.passwordHasher.verify(user.passwordHash, command.password);
    if (!isMatch) {
      throw AuthError.invalidCredentials();
    }

    // AUTH-4: Disabled account fails after valid password with its own error code.
    if (!user.isActive) {
      throw AuthError.accountDisabled();
    }

    const sessionToken = generateSecureToken();
    const csrfToken = generateSecureToken();
    const now = Clock.now();
    const expiresAt = new Date(now.getTime() + this.absoluteTimeoutMs);

    const evicted = await this.txHost.run(user.tenantId, async () => {
      await this.repo.createSession({
        tenantId: user.tenantId,
        userId: user.id,
        tokenHash: sha256Hex(sessionToken),
        csrfTokenHash: sha256Hex(csrfToken),
        ip,
        userAgent,
        lastSeenAt: now,
        expiresAt,
      });
      return this.repo.evictExcessSessions(user.tenantId, user.id, MAX_SESSIONS_PER_USER);
    });

    if (evicted > 0) {
      this.log.info({ tenantId: user.tenantId, userId: user.id, evicted }, 'Evicted excess sessions');
    }

    return {
      user: {
        id: user.id,
        tenantId: user.tenantId,
        tenantName: user.tenantName,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
      sessionToken,
      csrfToken,
      idleTimeoutMinutes: this.config.SESSION_IDLE_TIMEOUT_MINUTES,
    };
  }

  public async resolveSession(rawToken: string): Promise<ResolvedSession> {
    const now = Clock.now();
    const tokenHash = sha256Hex(rawToken);

    return this.txHost.runSystem(async () => {
      const session = await this.repo.findSessionByTokenHash(tokenHash);
      if (!session) {
        return { status: 'invalid' };
      }

      if (!session.isActive) {
        await this.repo.deleteSession(session.tenantId, session.sessionId);
        return { status: 'invalid' };
      }

      const isAbsoluteExpired = session.expiresAt.getTime() <= now.getTime();
      const isIdleExpired = session.lastSeenAt.getTime() + this.idleTimeoutMs <= now.getTime();
      if (isAbsoluteExpired || isIdleExpired) {
        await this.repo.deleteSession(session.tenantId, session.sessionId);
        return { status: 'expired' };
      }

      // AUTH-2: Throttle last_seen_at writes to at most once per minute.
      if (now.getTime() - session.lastSeenAt.getTime() >= TOUCH_INTERVAL_MS) {
        await this.repo.touchSession(session.tenantId, session.sessionId, now);
      }

      return { status: 'valid', session };
    });
  }

  public async logout(tenantId: string, sessionId: string): Promise<void> {
    await this.txHost.run(tenantId, async () => {
      await this.repo.deleteSession(tenantId, sessionId);
    });
  }

  /** AUTH-3: Revoke all sessions of a user (called on role change or deactivation). */
  public async revokeUserSessions(tenantId: string, userId: string): Promise<void> {
    await this.txHost.run(tenantId, async () => {
      await this.repo.deleteUserSessions(tenantId, userId);
    });
  }

  /** DATA-44: Bounded cleanup of expired sessions. */
  public async cleanupExpiredSessions(): Promise<number> {
    const now = Clock.now();
    return this.txHost.runSystem(() => this.repo.deleteExpiredSessions(now));
  }
}
