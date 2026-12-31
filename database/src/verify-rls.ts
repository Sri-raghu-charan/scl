import pg from "pg";

export const TENANT_TABLES = [
  "school_branding",
  "school_memberships",
  "academic_years",
  "classes",
  "sections",
  "subjects",
  "teacher_assignments",
  "students",
  "student_login_credentials",
  "enrolments",
  "guardian_links",
  "signup_requests",
  "activation_codes",
  "parental_consents",
  "dpdp_requests",
  "import_jobs",
  "import_rows",
  "homework",
  "homework_attachments",
  "homework_student_status",
  "homework_views",
  "exams",
  "exam_subjects",
  "marks",
  "mark_audit_logs",
  "result_views",
  "fee_structures",
  "student_fee_ledger",
  "threads",
  "thread_messages",
  "thread_internal_notes",
  "thread_seen_receipts",
  "announcements",
  "announcement_reads",
  "notifications",
  "school_call_contacts",
  "audit_logs",
] as const;

export const ADMIN_FORBIDDEN_TABLES = [
  "students",
  "marks",
  "student_fee_ledger",
  "thread_messages",
  "thread_internal_notes",
  "homework",
] as const;

async function main() {
  const connectionString =
    process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("MIGRATION_DATABASE_URL is required");
  }

  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    const rlsRes = await client.query<{
      relname: string;
      relrowsecurity: boolean;
      relforcerowsecurity: boolean;
    }>(
      `SELECT relname, relrowsecurity, relforcerowsecurity
       FROM pg_class
       WHERE relkind = 'r' AND relname = ANY($1::text[])`,
      [TENANT_TABLES],
    );

    const byName = new Map(rlsRes.rows.map((r) => [r.relname, r]));
    const failures: string[] = [];

    for (const table of TENANT_TABLES) {
      const row = byName.get(table);
      if (!row || !row.relrowsecurity || !row.relforcerowsecurity) {
        failures.push(`Table ${table} missing ENABLE/FORCE ROW LEVEL SECURITY`);
      }
    }

    const roleRes = await client.query<{
      rolname: string;
      rolsuper: boolean;
      rolbypassrls: boolean;
    }>(
      `SELECT rolname, rolsuper, rolbypassrls FROM pg_roles WHERE rolname IN ('app_user', 'platform_admin')`,
    );

    for (const r of roleRes.rows) {
      if (r.rolsuper || r.rolbypassrls) {
        failures.push(`Role ${r.rolname} must NOT have SUPERUSER or BYPASSRLS`);
      }
    }

    for (const table of ADMIN_FORBIDDEN_TABLES) {
      const priv = await client.query<{ can_select: boolean }>(
        `SELECT has_table_privilege('platform_admin', $1, 'SELECT') AS can_select`,
        [table],
      );
      if (priv.rows[0]?.can_select) {
        failures.push(`platform_admin must NOT have SELECT on ${table}`);
      }
    }

    if (failures.length > 0) {
      console.error("[verify:rls] FAILURES:\n" + failures.join("\n"));
      process.exit(1);
    }
    console.info(
      `[verify:rls] OK: ${TENANT_TABLES.length} tenant tables forced RLS; role isolation verified.`,
    );
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(
    "[verify:rls] error:",
    err instanceof Error ? err.message : err,
  );
  process.exit(1);
});
