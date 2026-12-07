import type { Pool } from 'pg';
import type { Logger } from 'pino';
import { RateLimiterPostgres, RateLimiterRes } from 'rate-limiter-flexible';

import { RateLimitedException } from '../exception/api-exception.js';
import { MS_PER_SECOND, SECONDS_PER_MINUTE } from '../time/units.js';
import { sha256Hex } from './token-hash.js';

export const RateLimitName = {
  LOGIN: 'LOGIN',
  REGISTER: 'REGISTER',
} as const;

export type RateLimitName = (typeof RateLimitName)[keyof typeof RateLimitName];

const LOGIN_MAX_ATTEMPTS = 10;
const LOGIN_WINDOW_MINUTES = 15;
const LOGIN_WINDOW_SECONDS = LOGIN_WINDOW_MINUTES * SECONDS_PER_MINUTE;
const REGISTER_MAX_ATTEMPTS = 10;
const REGISTER_WINDOW_MINUTES = 15;
const REGISTER_WINDOW_SECONDS = REGISTER_WINDOW_MINUTES * SECONDS_PER_MINUTE;
const CLEANUP_BATCH_LIMIT = 500;

/** AUTH-6: Build SHA-256 rate limiter key from IP and identifier. */
export const limiterKey = (ip: string, identifier: string): string =>
  sha256Hex(`${ip}:${identifier.trim().toLowerCase()}`);

/** AUTH-6 & DATA-44: PostgreSQL-backed rate limiter service with bounded cleanup. */
export class RateLimitService {
  private readonly limiters: Record<RateLimitName, RateLimiterPostgres>;

  constructor(
    private readonly pool: Pool,
    private readonly logger: Logger,
  ) {
    this.limiters = {
      [RateLimitName.LOGIN]: new RateLimiterPostgres({
        storeClient: pool,
        tableName: 'rate_limits',
        tableCreated: true,
        keyPrefix: 'rl_login',
        points: LOGIN_MAX_ATTEMPTS,
        duration: LOGIN_WINDOW_SECONDS,
      }),
      [RateLimitName.REGISTER]: new RateLimiterPostgres({
        storeClient: pool,
        tableName: 'rate_limits',
        tableCreated: true,
        keyPrefix: 'rl_register',
        points: REGISTER_MAX_ATTEMPTS,
        duration: REGISTER_WINDOW_SECONDS,
      }),
    };
  }

  public async consume(name: RateLimitName, key: string): Promise<void> {
    const limiter = this.limiters[name];
    try {
      await limiter.consume(key);
    } catch (err: unknown) {
      if (err instanceof RateLimiterRes) {
        const retryAfter = Math.max(1, Math.ceil(err.msBeforeNext / MS_PER_SECOND));
        this.logger.warn({ limiter: name, retryAfter }, 'Rate limit exhausted');
        throw new RateLimitedException(retryAfter);
      }
      throw err;
    }
  }

  public async cleanupExpired(nowMs: number): Promise<number> {
    const res = await this.pool.query(
      `DELETE FROM rate_limits
       WHERE key IN (
         SELECT key FROM rate_limits WHERE expire < $1 LIMIT $2
       )`,
      [nowMs, CLEANUP_BATCH_LIMIT],
    );
    return res.rowCount ?? 0;
  }
}
