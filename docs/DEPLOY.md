# School Connect — Deployment & Operations Guide

> Local dev uses `infra/docker-compose.dev.yml` (PostgreSQL, Redis, MinIO, Mailpit, Nginx, 2 API replicas, worker, web, admin).

## Local One-Command Startup (Requires Docker Desktop)

```powershell
Copy-Item infra/.env.example infra/.env
docker compose -f infra/docker-compose.dev.yml --env-file infra/.env up --build
```

- School web app (same-origin `/api/v1`): `http://localhost:8080`
- Platform admin subdomain: `http://admin.localhost:8080`
- Mailpit UI (local email capture): `http://localhost:8025`
- MinIO Console (local S3): `http://localhost:9001`

## Bootstrap First Super Admin (CLI only — never via web)

```powershell
$env:MIGRATION_DATABASE_URL="postgresql://..."
$env:SUPER_ADMIN_EMAIL="admin@your-domain"
$env:SUPER_ADMIN_PASSWORD="..."
pnpm --filter @scl/api cli:create-super-admin
```

## Production Checklist

1. Provision managed/self-hosted PostgreSQL 17, Redis 7, S3-compatible private bucket (AES-256), and SMTP email provider.
2. Supply production secrets in environment/secret manager (never in git): `DATABASE_URL`, `ADMIN_DATABASE_URL`, `MIGRATION_DATABASE_URL`, `REDIS_URL`, `SESSION_SECRET`, `CSRF_SECRET`, `MFA_ENCRYPTION_KEY`, `S3_*`, `SMTP_*`.
3. Place TLS certificates in `${TLS_CERT_DIR}` and update domains in `infra/nginx/nginx.prod.conf`.
4. Run one-shot migrations: `docker compose -f infra/docker-compose.prod.yml run --rm migrate` and verify RLS: `pnpm --filter @scl/database verify:rls`.
5. Deploy stack: `docker compose -f infra/docker-compose.prod.yml up -d --build`.
6. Verify `/api/v1/health/live` and `/api/v1/health/ready` across both API replicas.

## Rollback

- Keep previous Docker image tags pinned per release SHA.
- Migrations are forward-only and backwards-compatible; roll back application containers to the previous tag without dropping schema objects.
- For data recovery, restore from the latest encrypted `pg_dump` backup into a clean PostgreSQL instance, run `verify:rls`, then switch `DATABASE_URL`.
