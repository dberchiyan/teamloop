import type { Pool } from 'pg';

/** DATA-43: Exclusive session-level Postgres advisory lock wrapper for scheduled housekeeping jobs. */
export class JobLock {
  constructor(private readonly pool: Pool) {}

  public async runExclusive<T>(name: string, fn: () => Promise<T>): Promise<{ isSkipped: boolean; result?: T }> {
    const client = await this.pool.connect();
    let acquired = false;
    try {
      const lockRes = await client.query<{ locked: boolean }>('SELECT pg_try_advisory_lock(hashtext($1)) AS locked', [
        name,
      ]);
      acquired = lockRes.rows[0]?.locked === true;
      if (!acquired) {
        return { isSkipped: true };
      }
      const result = await fn();
      return { isSkipped: false, result };
    } finally {
      if (acquired) {
        await client.query('SELECT pg_advisory_unlock(hashtext($1))', [name]).catch(() => undefined);
      }
      client.release();
    }
  }
}
