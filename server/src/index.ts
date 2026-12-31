import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import pino from "pino";
import { env } from "./config/env.js";
import { appPool } from "./db/pools.js";
import { errorHandler, requestContext } from "./middleware/core.js";
import { apiRouter } from "./routes/app.routes.js";
import { authRouter } from "./routes/auth.routes.js";

const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "*.password",
      "*.token",
      "*.email",
    ],
    censor: "[REDACTED]",
  },
});

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true,
    allowedHeaders: [
      "Content-Type",
      "X-CSRF-Token",
      "Idempotency-Key",
      "X-Request-Id",
    ],
  }),
);
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);
app.use(requestContext);

app.get("/api/v1/health/live", (_req, res) => {
  res.json({ status: "ok", stack: "PERN" });
});

app.get("/api/v1/health/ready", async (_req, res) => {
  try {
    await appPool.query("SELECT 1");
    res.json({ status: "ok", db: true });
  } catch {
    res.status(503).json({ status: "unavailable", db: false });
  }
});

app.use("/api/v1", authRouter);
app.use("/api/v1", apiRouter);
app.use(errorHandler);

const server = app.listen(env.PORT, "0.0.0.0", () => {
  logger.info({ port: env.PORT }, "School Connect Express API started");
});

const shutdown = async () => {
  server.close();
  await appPool.end().catch(() => undefined);
  process.exit(0);
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
