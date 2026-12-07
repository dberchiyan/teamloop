import { type UserRole, UserRoleSchema } from '@teamloop/contracts';
import { and, asc, eq, inArray, lte } from 'drizzle-orm';

import type { TxHost } from '../../common/db/tx-host.js';
import { sessions, tenants, users } from '../../db/schema/auth.schema.js';

export interface AuthUserRecord {
  readonly id: string;
  readonly tenantId: string;
  readonly tenantName: string;
  readonly email: string;
  readonly fullName: string;
  readonly passwordHash: string;
  readonly role: UserRole;
  readonly isActive: boolean;
}

export interface SessionRecord {
  readonly sessionId: string;
  readonly tenantId: string;
  readonly tenantName: string;
  readonly userId: string;
  readonly email: string;
  readonly fullName: string;
  readonly role: UserRole;
  readonly isActive: boolean;
  readonly csrfTokenHash: string;
  readonly lastSeenAt: Date;
  readonly expiresAt: Date;
}

export interface CreateSessionInput {
  readonly tenantId: string;
  readonly userId: string;
  readonly tokenHash: string;
  readonly csrfTokenHash: string;
  readonly ip: string;
  readonly userAgent: string;
  readonly lastSeenAt: Date;
  readonly expiresAt: Date;
}

const CLEANUP_BATCH_LIMIT = 500;

/** CORE-22 & DATA-2: Auth and session repository with explicit column projections. */
export class AuthRepo {
  constructor(private readonly txHost: TxHost) {}

  public async existsByEmail(email: string): Promise<boolean> {
    const [row] = await this.txHost.db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    return row !== undefined;
  }

  public async findUserByEmail(email: string): Promise<AuthUserRecord | undefined> {
    const [row] = await this.txHost.db
      .select({
        id: users.id,
        tenantId: users.tenantId,
        tenantName: tenants.name,
        email: users.email,
        fullName: users.fullName,
        passwordHash: users.passwordHash,
        role: users.role,
        isActive: users.isActive,
      })
      .from(users)
      .innerJoin(tenants, eq(tenants.id, users.tenantId))
      .where(eq(users.email, email))
      .limit(1);

    if (!row) {
      return undefined;
    }
    return {
      ...row,
      role: UserRoleSchema.parse(row.role),
    };
  }

  public async createTenant(name: string, slug: string, now: Date): Promise<{ id: string; name: string }> {
    const [row] = await this.txHost.db
      .insert(tenants)
      .values({ name, slug, createdAt: now, updatedAt: now })
      .returning({ id: tenants.id, name: tenants.name });
    if (!row) {
      throw new Error('Failed to create tenant.');
    }
    return row;
  }

  public async createInitialUser(input: {
    readonly tenantId: string;
    readonly email: string;
    readonly fullName: string;
    readonly passwordHash: string;
    readonly role: UserRole;
    readonly now: Date;
  }): Promise<AuthUserRecord> {
    const [row] = await this.txHost.db
      .insert(users)
      .values({
        tenantId: input.tenantId,
        email: input.email,
        fullName: input.fullName,
        passwordHash: input.passwordHash,
        role: input.role,
        isActive: true,
        createdAt: input.now,
        updatedAt: input.now,
      })
      .returning({
        id: users.id,
        tenantId: users.tenantId,
        email: users.email,
        fullName: users.fullName,
        passwordHash: users.passwordHash,
        role: users.role,
        isActive: users.isActive,
      });

    if (!row) {
      throw new Error('Failed to create user.');
    }
    return {
      ...row,
      tenantName: '',
      role: UserRoleSchema.parse(row.role),
    };
  }

  public async createSession(input: CreateSessionInput): Promise<string> {
    const [row] = await this.txHost.db
      .insert(sessions)
      .values({
        tenantId: input.tenantId,
        userId: input.userId,
        tokenHash: input.tokenHash,
        csrfTokenHash: input.csrfTokenHash,
        ip: input.ip,
        userAgent: input.userAgent,
        lastSeenAt: input.lastSeenAt,
        expiresAt: input.expiresAt,
        createdAt: input.lastSeenAt,
      })
      .returning({ id: sessions.id });
    if (!row) {
      throw new Error('Failed to create session.');
    }
    return row.id;
  }

  /** AUTH-3: Evict oldest sessions when user exceeds max active sessions. */
  public async evictExcessSessions(tenantId: string, userId: string, maxSessions: number): Promise<number> {
    const active = await this.txHost.db
      .select({ id: sessions.id })
      .from(sessions)
      .where(and(eq(sessions.tenantId, tenantId), eq(sessions.userId, userId)))
      .orderBy(asc(sessions.lastSeenAt), asc(sessions.createdAt));

    if (active.length <= maxSessions) {
      return 0;
    }
    const toDelete = active.slice(0, active.length - maxSessions).map((s) => s.id);
    await this.txHost.db.delete(sessions).where(and(eq(sessions.tenantId, tenantId), inArray(sessions.id, toDelete)));
    return toDelete.length;
  }

  /** AUTH-1: Resolve session + user + tenant in a single query. */
  public async findSessionByTokenHash(tokenHash: string): Promise<SessionRecord | undefined> {
    const [row] = await this.txHost.db
      .select({
        sessionId: sessions.id,
        tenantId: sessions.tenantId,
        tenantName: tenants.name,
        userId: users.id,
        email: users.email,
        fullName: users.fullName,
        role: users.role,
        isActive: users.isActive,
        csrfTokenHash: sessions.csrfTokenHash,
        lastSeenAt: sessions.lastSeenAt,
        expiresAt: sessions.expiresAt,
      })
      .from(sessions)
      .innerJoin(users, and(eq(users.tenantId, sessions.tenantId), eq(users.id, sessions.userId)))
      .innerJoin(tenants, eq(tenants.id, sessions.tenantId))
      .where(eq(sessions.tokenHash, tokenHash))
      .limit(1);

    if (!row) {
      return undefined;
    }
    return {
      ...row,
      role: UserRoleSchema.parse(row.role),
    };
  }

  public async touchSession(tenantId: string, sessionId: string, now: Date): Promise<void> {
    await this.txHost.db
      .update(sessions)
      .set({ lastSeenAt: now })
      .where(and(eq(sessions.tenantId, tenantId), eq(sessions.id, sessionId)));
  }

  public async deleteSession(tenantId: string, sessionId: string): Promise<void> {
    await this.txHost.db.delete(sessions).where(and(eq(sessions.tenantId, tenantId), eq(sessions.id, sessionId)));
  }

  public async deleteUserSessions(tenantId: string, userId: string): Promise<void> {
    await this.txHost.db.delete(sessions).where(and(eq(sessions.tenantId, tenantId), eq(sessions.userId, userId)));
  }

  public async deleteExpiredSessions(now: Date): Promise<number> {
    const expired = await this.txHost.db
      .select({ id: sessions.id })
      .from(sessions)
      .where(lte(sessions.expiresAt, now))
      .limit(CLEANUP_BATCH_LIMIT);

    if (expired.length === 0) {
      return 0;
    }
    await this.txHost.db.delete(sessions).where(
      inArray(
        sessions.id,
        expired.map((item) => item.id),
      ),
    );
    return expired.length;
  }
}
