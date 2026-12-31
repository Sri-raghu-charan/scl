import pg from "pg";
import { env } from "../config/env.js";

/**
 * Dual PostgreSQL pools:
 * - `appPool` connects as restricted `app_user` (forced RLS active, cannot bypass).
 * - `adminPool` connects as `platform_admin` (platform tables & anonymized aggregate views only).
 */
export const appPool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

export const adminPool = new pg.Pool({
  connectionString: env.ADMIN_DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

/**
 * Runs a callback inside a transaction with transaction-local tenant context
 * set exclusively from the verified server session.
 */
export async function withTenantTx<T>(
  ctx: { schoolId: string; userId: string },
  fn: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await appPool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      "SELECT set_config('app.school_id', $1, true), set_config('app.user_id', $2, true)",
      [ctx.schoolId, ctx.userId],
    );
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

export async function withPlatformLookup<T>(
  fn: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await appPool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

export async function withAdminTx<T>(
  fn: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await adminPool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}
