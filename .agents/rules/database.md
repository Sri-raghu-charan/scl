---
trigger: glob
globs: "packages/db/**/*.{sql,ts,js,json}, **/migrations/**/*.{sql,ts,js}"
description: "Database rules for PostgreSQL schema design, multi-tenant RLS, indexes, and migrations."
---

# Database Rules (PostgreSQL & Migrations)

- Every tenant-scoped table must include `school_id` (`NOT NULL`), an index covering `school_id` (plus composite indexes matching common query filters/sorts), and foreign keys with explicit `ON DELETE` behavior.
- Enable and **force** Row-Level Security on every tenant-scoped table:
  `ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;`
  `ALTER TABLE <table> FORCE ROW LEVEL SECURITY;`
- Create explicit `USING` and `WITH CHECK` policies scoping rows to the active session tenant setting (e.g., `current_setting('app.school_id', true)::uuid`).
- Keep migrations forward-only, small, idempotent where safe, and backwards-compatible with running app code; never edit an already-applied migration.
- Pair every schema/policy migration with a tenant-isolation test proving cross-school reads and writes are denied.
- Follow the `safe-migration` skill for every migration.
