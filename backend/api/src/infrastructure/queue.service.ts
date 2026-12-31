import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { Queue } from "bullmq";
import type { AppEnv } from "../config/env.js";

export const QUEUE_NAMES = {
  IMPORTS: "scl-csv-imports",
  EMAILS: "scl-emails",
  CLEANUP: "scl-cleanup",
} as const;

@Injectable()
export class QueueService implements OnModuleDestroy {
  readonly importsQueue: Queue;
  readonly emailsQueue: Queue;
  readonly cleanupQueue: Queue;

  constructor(env: AppEnv) {
    const connection = { url: env.REDIS_URL };
    this.importsQueue = new Queue(QUEUE_NAMES.IMPORTS, { connection });
    this.emailsQueue = new Queue(QUEUE_NAMES.EMAILS, { connection });
    this.cleanupQueue = new Queue(QUEUE_NAMES.CLEANUP, { connection });
  }

  async getHealth(): Promise<
    Record<string, { waiting: number; active: number; failed: number }>
  > {
    const [imp, em, cl] = await Promise.all([
      this.importsQueue.getJobCounts("waiting", "active", "failed"),
      this.emailsQueue.getJobCounts("waiting", "active", "failed"),
      this.cleanupQueue.getJobCounts("waiting", "active", "failed"),
    ]);
    return {
      imports: {
        waiting: imp.waiting ?? 0,
        active: imp.active ?? 0,
        failed: imp.failed ?? 0,
      },
      emails: {
        waiting: em.waiting ?? 0,
        active: em.active ?? 0,
        failed: em.failed ?? 0,
      },
      cleanup: {
        waiting: cl.waiting ?? 0,
        active: cl.active ?? 0,
        failed: cl.failed ?? 0,
      },
    };
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all([
      this.importsQueue.close(),
      this.emailsQueue.close(),
      this.cleanupQueue.close(),
    ]);
  }
}
