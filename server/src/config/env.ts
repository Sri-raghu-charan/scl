import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgresql://app_user:change_me_local_app@localhost:5432/scl"),
  ADMIN_DATABASE_URL: z
    .string()
    .min(1)
    .default(
      "postgresql://platform_admin:change_me_local_admin@localhost:5432/scl",
    ),
  SESSION_SECRET: z
    .string()
    .min(16)
    .default("dev_only_session_secret_change_in_prod"),
  MFA_ENCRYPTION_KEY: z
    .string()
    .min(16)
    .default("dev_only_mfa_key_change_in_prod_xx"),
  COOKIE_SECURE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default("ap-south-1"),
  S3_BUCKET: z.string().default("scl-private"),
  S3_ACCESS_KEY_ID: z.string().default(""),
  S3_SECRET_ACCESS_KEY: z.string().default(""),
});

export type ServerEnv = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): ServerEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  if (parsed.data.NODE_ENV === "production" && !parsed.data.COOKIE_SECURE) {
    throw new Error("COOKIE_SECURE must be true in production");
  }
  return parsed.data;
}

export const env = loadEnv();
