import pino from "pino";

export function createLogger(level: string = process.env.LOG_LEVEL ?? "info") {
  return pino({
    level,
    base: { service: "scl-api" },
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "req.headers['x-csrf-token']",
        "res.headers['set-cookie']",
        "*.password",
        "*.passwordHash",
        "*.secret",
        "*.token",
        "*.email",
        "*.phone",
        "*.fullName",
        "*.admissionNo",
      ],
      censor: "[REDACTED]",
    },
  });
}
