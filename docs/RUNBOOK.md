# School Connect — Encrypted Backup & Restore Runbook

## Automated Encrypted Backup

```bash
# Run from cron / CI backup host against primary PostgreSQL
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
pg_dump --format=custom --no-owner "$MIGRATION_DATABASE_URL" \
  | openssl enc -aes-256-cbc -pbkdf2 -salt -pass env:BACKUP_ENCRYPTION_KEY \
  -out "scl-backup-${STAMP}.dump.enc"
```

Upload `scl-backup-${STAMP}.dump.enc` to an offsite encrypted bucket with lifecycle retention (daily 30d, monthly 1y).

## Tested Restore Drill (Mandatory Before Production)

1. Start a fresh, empty PostgreSQL 17 instance.
2. Decrypt and restore:
   ```bash
   openssl enc -d -aes-256-cbc -pbkdf2 -pass env:BACKUP_ENCRYPTION_KEY \
     -in scl-backup-<STAMP>.dump.enc \
     | pg_restore --no-owner --dbname="$RESTORE_DATABASE_URL"
   ```
3. Run role & RLS verification:
   ```bash
   MIGRATION_DATABASE_URL="$RESTORE_DATABASE_URL" pnpm --filter @scl/database verify:rls
   ```
4. Verify row counts for `schools`, `students`, `marks`, `student_fee_ledger`, and `audit_logs`.
5. Record date, restore duration, and verification output in `docs/RELEASE-REPORT.md`.

## Incident Response

- **Suspected compromised school account**: Suspend the school in Platform Admin (immediately evicts all Redis sessions for that school), rotate secrets if exposed, inspect `platform_audit_logs` and tenant `audit_logs`.
- **Database/Redis restart**: Both API replicas and BullMQ worker reconnect automatically; `/api/v1/health/ready` returns `503` until dependencies recover so Nginx stops routing unhealthy pods.
- **Worker crash mid-import**: Inspect `import_jobs` (`status = 'processing'`) and re-enqueue; row inserts are idempotent.
