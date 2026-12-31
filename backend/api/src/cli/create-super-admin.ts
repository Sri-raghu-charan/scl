import argon2 from "argon2";
import pg from "pg";
import { emailSchema, passwordSchema, uuidv7 } from "@scl/shared";

/**
 * Server-side CLI only: creates or updates the initial super admin account.
 * Super admins can NEVER be created via any HTTP route.
 *
 * Usage:
 *   SUPER_ADMIN_EMAIL=... SUPER_ADMIN_PASSWORD=... SUPER_ADMIN_NAME=... pnpm --filter @scl/api cli:create-super-admin
 */
async function main() {
  const connectionString =
    process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
  const email = emailSchema.parse(process.env.SUPER_ADMIN_EMAIL);
  const password = passwordSchema.parse(process.env.SUPER_ADMIN_PASSWORD);
  const fullName = (
    process.env.SUPER_ADMIN_NAME ?? "Platform Super Admin"
  ).trim();

  if (!connectionString) throw new Error("MIGRATION_DATABASE_URL is required");

  const hash = await argon2.hash(password, { type: argon2.argon2id });
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query("BEGIN");
    const uid = uuidv7();
    await client.query(
      `INSERT INTO users (id, email, full_name, is_super_admin, status)
       VALUES ($1, $2, $3, true, 'active')
       ON CONFLICT (email) DO UPDATE SET is_super_admin = true, status = 'active'`,
      [uid, email, fullName],
    );
    const res = await client.query<{ id: string }>(
      "SELECT id FROM users WHERE email = $1",
      [email],
    );
    const userId = res.rows[0]?.id ?? uid;
    await client.query(
      `INSERT INTO password_credentials (user_id, password_hash, must_change_password)
       VALUES ($1, $2, false)
       ON CONFLICT (user_id) DO UPDATE SET password_hash = EXCLUDED.password_hash, changed_at = now()`,
      [userId, hash],
    );
    await client.query("COMMIT");
    console.info(
      "[cli:create-super-admin] Super admin ensured; MFA setup will be required on first login.",
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(
    "[cli:create-super-admin] failed:",
    err instanceof Error ? err.message : err,
  );
  process.exit(1);
});
