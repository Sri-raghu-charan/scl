-- School Connect — Forced Row-Level Security Policies & Role Grants
-- Every tenant table has ENABLE + FORCE ROW LEVEL SECURITY.
-- Missing app.school_id yields NULL => zero rows returned, inserts rejected.

DO $$
DECLARE
  tbl text;
  tenant_tables text[] := ARRAY[
    'school_branding',
    'school_memberships',
    'academic_years',
    'classes',
    'sections',
    'subjects',
    'teacher_assignments',
    'students',
    'student_login_credentials',
    'enrolments',
    'guardian_links',
    'signup_requests',
    'activation_codes',
    'parental_consents',
    'dpdp_requests',
    'import_jobs',
    'import_rows',
    'homework',
    'homework_attachments',
    'homework_student_status',
    'homework_views',
    'exams',
    'exam_subjects',
    'marks',
    'mark_audit_logs',
    'result_views',
    'fee_structures',
    'student_fee_ledger',
    'threads',
    'thread_messages',
    'thread_internal_notes',
    'thread_seen_receipts',
    'announcements',
    'announcement_reads',
    'notifications',
    'school_call_contacts',
    'audit_logs'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I;', tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I USING (school_id = safe_current_uuid(''app.school_id'')) WITH CHECK (school_id = safe_current_uuid(''app.school_id''));',
      tbl
    );
  END LOOP;
END
$$;

-- Anonymized aggregate view exclusively for platform_admin (no student PII, marks, fees, or messages).
CREATE OR REPLACE VIEW v_platform_school_stats AS
SELECT
  s.id AS school_id,
  s.code AS school_code,
  s.name AS school_name,
  s.status,
  s.storage_bytes,
  s.created_at,
  COALESCE((SELECT COUNT(*) FROM students st WHERE st.school_id = s.id AND st.status = 'active'), 0)::bigint AS active_student_count,
  COALESCE((SELECT COUNT(*) FROM school_memberships sm WHERE sm.school_id = s.id AND sm.status = 'active'), 0)::bigint AS active_member_count,
  COALESCE((SELECT COUNT(*) FROM school_memberships sm JOIN users u ON u.id = sm.user_id WHERE sm.school_id = s.id AND u.last_seen_at >= now() - interval '30 days'), 0)::bigint AS active_users_30d
FROM schools s;

-- Runtime app_user grants (tenant + auth tables only; append-only tables cannot UPDATE/DELETE).
GRANT USAGE ON SCHEMA public TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  schools, users, password_credentials, mfa_totp, school_registrations, app_feedback,
  consent_versions, school_branding, school_memberships, academic_years, classes,
  sections, subjects, teacher_assignments, students, student_login_credentials,
  enrolments, guardian_links, signup_requests, activation_codes, parental_consents,
  dpdp_requests, import_jobs, import_rows, homework, homework_attachments,
  homework_student_status, homework_views, exams, exam_subjects, marks, result_views,
  fee_structures, threads, thread_messages, thread_internal_notes,
  thread_seen_receipts, announcements, announcement_reads, notifications,
  school_call_contacts
TO app_user;

GRANT SELECT, INSERT ON
  audit_logs, mark_audit_logs, student_fee_ledger, platform_audit_logs
TO app_user;

GRANT SELECT ON system_settings TO app_user;

-- platform_admin grants: ONLY platform tables & anonymized aggregate view.
-- Explicitly NO access to students, marks, student_fee_ledger, thread_messages, thread_internal_notes, homework.
GRANT USAGE ON SCHEMA public TO platform_admin;
GRANT SELECT, UPDATE ON schools, school_registrations, app_feedback, system_settings TO platform_admin;
GRANT SELECT, INSERT ON platform_audit_logs TO platform_admin;
GRANT SELECT ON v_platform_school_stats TO platform_admin;

REVOKE ALL ON
  students, student_login_credentials, enrolments, guardian_links,
  marks, mark_audit_logs, result_views,
  fee_structures, student_fee_ledger,
  homework, homework_attachments, homework_student_status, homework_views,
  threads, thread_messages, thread_internal_notes, thread_seen_receipts
FROM platform_admin;
