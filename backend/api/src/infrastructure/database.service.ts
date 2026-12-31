import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import pg from "pg";
import type { AppEnv } from "../config/env.js";

/**
 * Dual PostgreSQL pools:
 * - `appPool` connects as restricted `app_user` (RLS enforced, cannot bypass).
 * - `adminPool` connects as `platform_admin` (platform tables + aggregate views only).
 */
@Injectable()
export class DatabaseService implements OnModuleDestroy {
  readonly appPool: pg.Pool;
  readonly adminPool: pg.Pool;

  constructor(env: AppEnv) {
    this.appPool = new pg.Pool({
      connectionString: env.DATABASE_URL,
      max: 20,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
    this.adminPool = new pg.Pool({
      connectionString: env.ADMIN_DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }

  /**
   * Executes a callback inside a transaction with transaction-local tenant context
   * derived strictly from the server session — never client input.
   */
  async withTenantTx<T>(
    context: { schoolId: string; userId: string },
    fn: (client: pg.PoolClient) => Promise<T>,
  ): Promise<T> {
    const client = await this.appPool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        "SELECT set_config('app.school_id', $1, true), set_config('app.user_id', $2, true)",
        [context.schoolId, context.userId],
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

  /**
   * For unauthenticated/cross-school lookups (login, school registration, public school list).
   * Tenant RLS remains active with NULL school_id so tenant tables return zero rows.
   */
  async withPlatformLookup<T>(
    fn: (client: pg.PoolClient) => Promise<T>,
  ): Promise<T> {
    const client = await this.appPool.connect();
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

  async withAdminTx<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
    const client = await this.adminPool.connect();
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

  async ping(): Promise<boolean> {
    const res = await this.appPool.query("SELECT 1 AS ok");
    return res.rows.length === 1;
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all([this.appPool.end(), this.adminPool.end()]);
  }
}
