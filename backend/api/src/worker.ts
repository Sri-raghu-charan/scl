import { Worker } from "bullmq";
import { loadEnv } from "./config/env.js";
import { createLogger } from "./common/logger.js";
import { DatabaseService } from "./infrastructure/database.service.js";
import { EmailService } from "./infrastructure/email.service.js";
import { QUEUE_NAMES } from "./infrastructure/queue.service.js";

async function startWorker() {
  const env = loadEnv();
  const logger = createLogger(env.LOG_LEVEL);
  const db = new DatabaseService(env);
  const email = new EmailService(env);
  const connection = { url: env.REDIS_URL };

  const emailWorker = new Worker(
    QUEUE_NAMES.EMAILS,
    async (job) => {
      const data = job.data as { to: string; subject: string; text: string };
      await email.send(data);
      logger.info(
        { jobId: job.id, queue: QUEUE_NAMES.EMAILS },
        "Email dispatched",
      );
    },
    { connection, concurrency: 5 },
  );

  const importWorker = new Worker(
    QUEUE_NAMES.IMPORTS,
    async (job) => {
      const { schoolId, jobId } = job.data as {
        schoolId: string;
        jobId: string;
      };
      await db.withTenantTx(
        { schoolId, userId: "00000000-0000-0000-0000-000000000000" },
        async (client) => {
          await client.query(
            `UPDATE import_jobs SET status = 'processing', updated_at = now() WHERE id = $1 AND status = 'queued'`,
            [jobId],
          );
        },
      );
      logger.info(
        { jobId: job.id, schoolId, importJobId: jobId },
        "CSV import job claimed",
      );
    },
    { connection, concurrency: 2 },
  );

  const shutdown = async () => {
    logger.info("Shutting down BullMQ worker");
    await Promise.all([
      emailWorker.close(),
      importWorker.close(),
      db.onModuleDestroy(),
    ]);
    process.exit(0);
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
  logger.info("School Connect worker started");
}

startWorker().catch((err) => {
  console.error(
    "Worker startup failed:",
    err instanceof Error ? err.message : err,
  );
  process.exit(1);
});
