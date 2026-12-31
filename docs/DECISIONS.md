# Architecture & Dependency Decisions

Pinned, peer-dependency-verified versions checked against the npm registry on `2026-12-31`.

## Core Runtime & Monorepo

| Tool / Package | Pinned Version | Rationale |
| --- | --- | --- |
| Node.js | `>=22.17.0` (CI: `22`) | Installed local runtime is `v22.17.0`; compatible with Next 16, Nest 12, Vitest 5, Helmet 9, Testcontainers 11 |
| `pnpm` | `12.31.0` | Fast workspace-aware package manager with strict node_modules |
| `turbo` | `2.11.19` | Task graph caching across `frontend/*`, `backend/*`, `database`, `shared` |
| `typescript` | `6.0.3` | Latest version satisfying `typescript-eslint@8.79.0` & `eslint-config-next@16.5.3` (`<6.1.0`) and `@nestjs/swagger@12.2.0` (`^6.0.0`) |
| `@types/node` | `22.20.8` | Matches Node 22 runtime (avoids Node 26-only type mismatches) |

## Frontend (`frontend/web`, `frontend/admin`)

| Package | Pinned Version | Rationale |
| --- | --- | --- |
| `next` | `16.5.3` | App Router, RSC, CSP nonce support, standalone Docker output |
| `react` / `react-dom` | `19.3.1` | Required peer of Next 16 |
| `tailwindcss` / `@tailwindcss/postcss` | `4.3.5` | Design tokens via CSS theme variables |
| `lucide-react` | `1.98.0` | Minimal line icons (no emoji icons) |
| `next-intl` | `4.17.5` | English (`en`) and Telugu (`te`) localization |
| `@tanstack/react-query` | `5.109.0` | Caching, retries, optimistic UX, cache invalidation |
| `react-hook-form` / `@hookform/resolvers` | `7.94.0` / `7.1.2` | Typed forms with Zod v4 resolver |
| `zod` | `4.6.7` | Shared boundary validation across frontend, API, and config |
| `@fontsource-variable/anek-latin` | `6.0.2` | Self-hosted Anek Latin font (zero external CDN requests) |
| `@fontsource-variable/anek-telugu` | `6.0.0` | Self-hosted Anek Telugu font (zero external CDN requests) |
| `clsx` / `tailwind-merge` / `class-variance-authority` | `2.1.1` / `3.7.3` / `0.7.1` | Standard shadcn/ui styling utilities |

## Backend (`backend/api`) & Data (`database`)

| Package | Pinned Version | Rationale |
| --- | --- | --- |
| `@nestjs/core` / `common` / `platform-express` | `12.8.0` | Modular monolith framework with Express 5 |
| `@nestjs/swagger` | `12.2.0` | OpenAPI spec generated from code |
| `@nestjs/config` | `12.1.2` | Validated environment configuration |
| `@nestjs/throttler` | `6.8.0` | Account + IP rate limiting |
| `reflect-metadata` / `rxjs` | `0.2.2` / `7.8.2` | NestJS runtime peers |
| `helmet` | `9.0.0` | Security headers & CSP |
| `cookie-parser` | `1.4.7` | HttpOnly session & CSRF cookie parsing |
| `argon2` | `0.45.3` | Argon2id password & recovery-code hashing |
| `ioredis` / `bullmq` | `6.2.0` / `6.9.13` | Sessions, rate limits, pub/sub, background jobs |
| `pg` / `drizzle-orm` / `drizzle-kit` | `8.23.1` / `0.45.4` / `0.31.11` | Parameterized SQL + SQL migrations + forced RLS |
| `pino` / `pino-http` / `pino-pretty` | `10.4.0` / `11.0.0` / `13.2.0` | Fast structured JSON logging with PII redaction |
| `@aws-sdk/client-s3` / `s3-request-presigner` | `3.1200.0` | S3-compatible storage (MinIO locally) + short signed URLs |
| `nodemailer` | `11.4.1` | Email adapter (Mailpit SMTP locally) |
| `otpauth` | `9.6.0` | TOTP MFA for super admin and school owner |
| `csv-parse` / `csv-stringify` | `7.0.3` / `6.9.0` | Bulk CSV onboarding + safe export |

## Testing & Quality

| Package | Pinned Version | Rationale |
| --- | --- | --- |
| `vitest` / `@vitest/coverage-v8` | `5.1.2` | Fast unit & integration testing with branch coverage gates |
| `testcontainers` / `postgresql` / `redis` | `11.14.0` | Compatible with Node `v22.17.0` (`v12` requires `>=22.22`) |
| `@playwright/test` / `@axe-core/playwright` | `1.66.1` / `4.14.1` | Cross-browser E2E + accessibility checks |
| `eslint` / `@eslint/js` / `typescript-eslint` | `10.17.0` / `10.0.1` / `8.79.0` | Strict TS linting |
| `eslint-config-next` | `16.5.3` | Next.js & Core Web Vitals rules |
| `tsx` | `4.23.18` | Direct TS script execution (seeds, CLI, migrations) |
| `lefthook` / `commitlint` / `knip` / `jscpd` / `prettier` | `2.3.3` / `21.3.0` / `6.59.0` / `5.5.0` / `3.10.3` | Automated pre-commit & CI quality gates |

## Key Architecture Decisions

1. **Modular monolith + separate worker entrypoint** (`backend/api/src/main.ts` and `worker.ts`): avoids microservice sprawl while allowing independent scaling of HTTP replicas (`>= 2`) and BullMQ jobs.
2. **PostgreSQL forced RLS + separate `platform_admin` role**: tenant isolation is enforced inside the database engine using transaction-local `app.school_id` and `app.user_id` set from the server session only — never client input.
3. **Display-only fee ledger (append-only)**: dues, concessions, receipts, and reversals are immutable rows; balances are computed by summation. No payment gateway or pay button.
4. **No mock data in production code**: seeds live strictly in `database/seeds/` for local dev, visual preview, and k6 scale testing.
5. **Local adapters**: Mailpit (SMTP) for email, MinIO for S3-compatible storage, console/no-op privacy-scrubbed error reporter until owner supplies production credentials.
