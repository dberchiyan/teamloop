import { AsyncLocalStorage } from 'node:async_hooks';

import { sql } from 'drizzle-orm';

import type { AppDatabase } from './pool.js';

type TransactionClient = Parameters<Parameters<AppDatabase['transaction']>[0]>[0];
export type DbExecutor = AppDatabase | TransactionClient;

/** DATA-10 & DATA-18: AsyncLocalStorage transaction host setting Postgres RLS tenant_id per transaction. */
export class TxHost {
  private readonly rootDb: AppDatabase;
  private readonly storage = new AsyncLocalStorage<TransactionClient>();

  constructor(rootDb: AppDatabase) {
    this.rootDb = rootDb;
  }

  public get db(): DbExecutor {
    return this.storage.getStore() ?? this.rootDb;
  }

  public async run<T>(tenantId: string, fn: () => Promise<T>): Promise<T> {
    if (this.storage.getStore()) {
      return fn();
    }
    return this.rootDb.transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('app.system_bypass', 'off', true)`);
      await tx.execute(sql`SELECT set_config('app.tenant_id', ${tenantId}, true)`);
      return this.storage.run(tx, fn);
    });
  }

  public async runSystem<T>(fn: () => Promise<T>): Promise<T> {
    if (this.storage.getStore()) {
      return fn();
    }
    return this.rootDb.transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('app.tenant_id', '', true)`);
      await tx.execute(sql`SELECT set_config('app.system_bypass', 'on', true)`);
      return this.storage.run(tx, fn);
    });
  }
}
