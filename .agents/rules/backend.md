---
trigger: glob
globs: "apps/api/**/*.{ts,js,json}"
description: "Backend rules for NestJS API modules, validation, auth, and multi-tenant safety."
---

# Backend Rules (`apps/api/`)

- Keep controllers thin: validate input with DTOs/schemas, delegate business logic to services, and keep database queries in repositories/data-access layers.
- Enforce authentication and authorization explicitly on every route (fail closed; never rely on client-provided `school_id` without verifying membership/tenant scope).
- Pass tenant context (`school_id`) into every PostgreSQL session/transaction so Row-Level Security (RLS) is always active.
- Use parameterized queries only; never interpolate untrusted input into SQL, shell commands, or templates.
- Return structured, safe error responses; never leak stack traces, SQL errors, or secrets to clients.
- Use constant-time comparisons for tokens/signatures and keep security headers, CORS, and rate limiting strict.
- Add unit and integration tests for business rules, auth boundaries, and negative/tenant-isolation cases.
