---
name: safe-migration
description: Use when creating or modifying any PostgreSQL migration or schema table to enforce school_id scoping, forced RLS, indexes, and tenant isolation testing.
---

# Safe Migration

## Checklist for Every Tenant-Scoped Table

1. **Search first**: Inspect existing migrations and schema files for naming, ID type, and timestamp conventions.
2. **Tenant column**: Add `school_id uuid NOT NULL REFERENCES schools(id)` (or matching project tenant key type).
3. **Forced RLS**:
   ```sql
   ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;
   ALTER TABLE <table> FORCE ROW LEVEL SECURITY;

   CREATE POLICY <table>_tenant_isolation ON <table>
     USING (school_id = current_setting('app.school_id', true)::uuid)
     WITH CHECK (school_id = current_setting('app.school_id', true)::uuid);
   ```
4. **Indexes**: Add an index on `school_id` and composite indexes for real query predicates/ordering.
5. **Migration hygiene**: Keep it small, forward-only, and backwards-compatible with deployed code. Never edit an already-applied migration.
6. **Isolation test**: Write and run an integration test that seeds rows for School A and School B, then verifies:
   - Setting `app.school_id` to School A returns only School A rows.
   - School A cannot `INSERT`, `UPDATE`, or `DELETE` School B rows.
   - Unset/empty `app.school_id` returns zero rows and rejects inserts.
7. **Verify**: Apply the migration to a clean database, re-run the test suite, and report the exact command output.
