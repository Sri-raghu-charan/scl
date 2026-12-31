# School Connect — Progress

## Now

- **Milestone:** Foundation + vertical slices across M0–M8 built, compiled, linted, and unit-tested
- **Branch:** `feat/m0-foundation`
- **Last commit:** pending this commit (on top of `ed17e3d`)
- **Exact next action:** Owner installs Docker Desktop & runs `gh auth login`; then run `docker compose -f infra/docker-compose.dev.yml up --build`, execute `verify:rls` + `seed:dev` + live Testcontainers/Playwright/k6/ZAP suites, capture Parent/Teacher/Principal home screenshots for UI approval, complete remaining interactive forms (CSV upload UI, bulk marks grid UI, fee entry/reversal UI, thread detail + internal notes UI, admin console pages), and open/merge milestone PRs.
- **Blockers (owner environment / credentials):**
  - **Docker Desktop not installed**: blocks `docker compose`, live PostgreSQL/Redis/MinIO/Mailpit runtime checks, `migrate` + `verify:rls`, Testcontainers integration tests, and tested backup restore drill.
  - **`gh auth login` & GitHub PAT not completed**: blocks creating/merging PRs, branch protection on `main`, and GitHub MCP calls.
  - **Missing owner inputs** (listed under **Needs Owner** below).

## Needs Owner

- **Company logo & brand mark**: School Connect SVG/PNG logo (light & dark).
- **GitHub setup**: `gh auth login`, paste fine-grained PAT in `~/.gemini/config/mcp_config.json`, enable branch protection on `main` (`quality` required check).
- **Local environment**: Install & start Docker Desktop; optionally upgrade Node `v22.17.0` → `v22.22+` / `v26.15.1` LTS (clears engine warnings from `skills@1.13.1`, `testcontainers@12`, `hashery`, `hookified`).
- **Staging/production hosting**: Server/VPS (e.g., `ap-south-1`), domain + `admin.<domain>`, TLS certs.
- **Email provider / S3 bucket / error tracking / backup encryption key**: Local adapters configured (Mailpit, MinIO, structured pino redaction).
- **Legal review**: Draft Privacy Policy (India DPDP Act), Terms of Service, and parental consent notice text (`frontend/web/src/app/{privacy,terms}/page.tsx`, `database/seeds/dev-seed.ts`).
- **UI approval gate**: Review live Parent, Teacher, and Principal home screens once running against seeded DB.

---

## Verification Snapshot (Actually Run)

- `pnpm install --frozen-lockfile` → **exit 0** (`2.2s`, supply-chain policies passed, `@scarf/scarf` blocked)
- `pnpm format:check` (Prettier `3.10.3`) → **exit 0**
- `eslint` across `shared`, `database`, `backend/api`, `frontend/web`, `frontend/admin`, `tests` → **exit 0** (`0` errors, `0` warnings)
- `@scl/shared`: build **exit 0**, `11/11` tests pass (`98.64%` stmts, `90.65%` branches, `100%` funcs, `98.58%` lines)
- `@scl/database`: build **exit 0** (37 tenant tables forced RLS, role separation, append-only triggers, Drizzle schema mirror, dev seed)
- `@scl/api`: build **exit 0**, `17/17` tests pass (`6` test files)
- `@scl/web`: Next.js `16.5.3` production build **exit 0** (`15/15` routes)
- `@scl/admin`: Next.js `16.5.3` production build **exit 0** (`3/3` routes)
- `@scl/tests` static security contract suite: `3/3` tests pass

## Checklist

Marks: `[ ]` todo · `[~]` in progress · `[x]` verified

### M0 — Repo, CI, Docker, Docs, Architecture
- [x] **M0.1** Update `AGENTS.md`, `docs/SPEC.md`, `docs/PROGRESS.md`, update `.agents/rules/*.md` globs to `frontend/**`, `backend/**`, `database/**`, create `feat/m0-foundation`.
- [x] **M0.2** Verify latest compatible versions against npm registry and record pinned versions in `docs/DECISIONS.md`.
- [x] **M0.3** Scaffold `pnpm` + Turborepo monorepo (`frontend/web`, `frontend/admin`, `backend/api`, `database`, `shared`, `infra`, `tests`, `docs`), `tsconfig.base.json`, ESLint, Prettier, `allowBuilds` allowlist.
- [x] **M0.4** Create `@scl/shared` (roles, UUIDv7, IST dates, WCAG AA accent adjuster, CSV formula safety, exact paisa money math, `problem+json`, strict Zod schemas) + unit tests (`90.65%` branch coverage).
- [x] **M0.5** Write `docs/ARCHITECTURE.md` (Mermaid system, ER, request-flow diagrams, role matrix, screen→API→table map, scaling triggers).
- [ ] **M0.6** Verify `infra/docker-compose.dev.yml` starts cleanly (files written; **blocked on Docker Desktop**).
- [x] **M0.7** Update `lefthook.yml`, `.github/workflows/ci.yml`, `infra/nginx/nginx.{dev,prod}.conf`.
- [ ] **M0.8** Open PR and merge `feat/m0-foundation` (**blocked on `gh auth login`**).

### M1 — Database, RLS, API Foundation
- [x] **M1.1** Write `database/migrations/0000_roles.sql`, `0001_initial_schema.sql`, `policies/0002_rls_policies.sql`, `src/migrate.ts`, `src/verify-rls.ts`, `schema/index.ts`, `seeds/dev-seed.ts`.
- [x] **M1.2** Build `backend/api` foundation: Zod env validation, redacted pino logger, `ProblemDetailsFilter`, `ZodValidationPipe`, default-deny `AccessGuard` (CSRF, forced password change, MFA, DPDP consent), dual DB pools (`app_user` + `platform_admin`), Redis/BullMQ/SSE/S3/SMTP adapters, OpenAPI, CLI super-admin bootstrap, worker entrypoint.
- [ ] **M1.3** Run `migrate`, `verify:rls`, and live Testcontainers cross-school isolation tests against real PostgreSQL & Redis (**blocked on Docker Desktop**).

### M2 — Design System & Home Screens
- [x] **M2.1** Scaffold `frontend/web` & `frontend/admin` with Tailwind v4, self-hosted Anek Latin & Anek Telugu fonts, light/dark tokens, EN/TE messages, PWA manifest & non-caching service worker, custom 404/500/offline, `noindex` headers, and legal draft / user guide pages.
- [x] **M2.2** Build tidy-school-register UI primitives (`StatePanel`, `RegisterRow`, `PublicBrandBar`, `SchoolShell` with 360px bottom tabs + desktop sidebar) and Launch, Login, Signup, Register School, Today Home, Homework, Fees, Messages, Approvals pages.
- [ ] **M2.3** Capture live 360px/desktop + light/dark + EN/TE screenshots of Parent, Teacher, and Principal homes and obtain owner UI approval (**blocked on running DB/API via Docker**).

### M3–M8 — Backend Modules Built; Full Interactive UI & Live E2E Remaining
- [x] **M3–M8 Backend API modules written & compiled** (12 modules with `<name>.module.ts`, controller, service, repository, `dto/`, policy, and unit tests): `audit`, `auth`, `schools`, `members`, `academics`, `homework`, `marks` (optimistic locking + audit + absent≠zero), `fees` (display-only append-only ledger, no pay endpoints), `communication` (internal notes + teacher complaint hiding), `notifications` (SSE via Redis pub/sub), `files` (magic bytes + short signed URLs), `platform-admin` (separate DB role + instant session eviction).
- [ ] **M3–M8 Remaining UI & Live Flows**: Interactive school setup wizard, CSV upload + activation codes UI, bulk marks grid editor + autosave UI, fee entry/reversal form UI, thread detail + internal notes + announcements + `tel:` calling hours UI, admin console interactive views, live MFA enrollment/challenge UI, and full Playwright E2E across all roles.

### M9–M11 — Performance, Security, Deployment
- [x] **M9/M10/M11 Artifacts created**: `tests/playwright.config.ts`, `tests/e2e/smoke.spec.ts`, `tests/security/isolation-contract.test.ts` (`3/3` passing), `tests/load/read-budget.js` (k6), `infra/docker-compose.prod.yml`, `docs/DEPLOY.md`, `docs/RUNBOOK.md`, `docs/RELEASE-REPORT.md`.
- [ ] **M9/M10/M11 Live Execution**: 50-school/25k-student seed & k6 run, bundle/LCP trace, full Chromium/Firefox/WebKit Playwright + axe sweep, Semgrep/Trivy/OWASP ZAP scans, resilience drills, staging deploy, and tested encrypted backup restore (**requires Docker Desktop, hosting/keys, and live runtime**).
