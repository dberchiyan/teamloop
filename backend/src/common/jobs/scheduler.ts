import { Cron } from 'croner';
import type { Logger } from 'pino';

import type { JobLock } from '../db/job-lock.js';

/** DATA-41 & DATA-43: UTC cron scheduler backed by JobLock with graceful shutdown. */
export class Scheduler {
  private readonly jobs: Cron[] = [];
  private readonly log: Logger;

  constructor(
    private readonly jobLock: JobLock,
    logger: Logger,
  ) {
    this.log = logger.child({ context: Scheduler.name });
  }

  public schedule(name: string, expression: string, task: () => Promise<number>): void {
    const job = new Cron(expression, { timezone: 'UTC', protect: true }, async () => {
      try {
        const outcome = await this.jobLock.runExclusive(name, task);
        if (outcome.isSkipped) {
          this.log.info({ job: name }, 'Scheduled job skipped (lock held)');
          return;
        }
        this.log.info({ job: name, count: outcome.result ?? 0 }, 'Scheduled job finished');
      } catch (err) {
        this.log.error({ err, job: name }, 'Scheduled job failed');
      }
    });
    this.jobs.push(job);
  }

  public stop(): void {
    for (const job of this.jobs) {
      job.stop();
    }
    this.jobs.length = 0;
  }
}
