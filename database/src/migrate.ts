import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbRoot = path.resolve(__dirname, "..");

function collectSqlFiles(): Array<{ name: string; fullPath: string }> {
  const dirs = ["migrations", "policies"];
  const files: Array<{ name: string; fullPath: string }> = [];
  for (const d of dirs) {
    const abs = path.join(dbRoot, d);
    for (const entry of readdirSync(abs)) {
      if (entry.endsWith(".sql")) {
        files.push({ name: `${d}/${entry}`, fullPath: path.join(abs, entry) });
      }
    }
  }
  return files.sort((a, b) =>
    path.basename(a.name).localeCompare(path.basename(b.name)),
  );
}

async function main() {
  const connectionString =
    process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("MIGRATION_DATABASE_URL (or DATABASE_URL) is required");
  }

  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query("SELECT pg_advisory_lock(71234567)");
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    const applied = await client.query<{ name: string }>(
      "SELECT name FROM schema_migrations",
    );
    const appliedSet = new Set(applied.rows.map((r) => r.name));

    for (const file of collectSqlFiles()) {
      if (appliedSet.has(file.name)) {
        console.info(`[migrate] skip ${file.name}`);
        continue;
      }
      const sql = readFileSync(file.fullPath, "utf8");
      console.info(`[migrate] apply ${file.name}`);
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [
          file.name,
        ]);
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }
    console.info("[migrate] done");
  } finally {
    await client
      .query("SELECT pg_advisory_unlock(71234567)")
      .catch(() => undefined);
    await client.end();
  }
}

main().catch((err) => {
  console.error("[migrate] failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
