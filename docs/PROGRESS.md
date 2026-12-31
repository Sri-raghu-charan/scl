# School Connect — Progress

## Now

- **Stack:** **PERN** (`PostgreSQL` + `Express 5` + `React 19 / Vite` + `Node.js`) using plain **`npm`**
- **Branch:** `feat/pern-stack` *(earlier Next.js + NestJS + pnpm version preserved on `feat/m0-foundation`)*
- **Last commit:** pending this commit
- **Exact next action:** Install Docker Desktop to run PostgreSQL migrations (`database/dist/src/migrate.js`) & `verify:rls`, then run `npm run dev` (`server` on `:4000`, `client` on `:5173`). Complete remaining interactive UI forms (school setup, CSV import, bulk marks grid, fee entry/reversal, thread detail, MFA screens), live Playwright E2E, k6, ZAP, and backup-restore drill.
- **Blockers:** Docker Desktop not installed locally; `gh auth login` not completed.

## Verified Results (`2026-12-31`)

- `npm install` (root) → **exit 0** (`0` vulnerabilities)
- `npm --prefix shared install && build && test` → **exit 0** (`11/11` tests, `98.64%` stmts, `90.65%` branches)
- `npm --prefix server run build && test` → **exit 0** (`5/5` tests)
- `npm --prefix client run build` → **exit 0** (`dist/assets/index-*.js`: `115.07 KB` gzipped, self-hosted Anek Latin & Telugu)
- `npm run format:check` → **exit 0**

## Checklist

- [x] **PERN switch**: `server/` (Express 5 + dual PostgreSQL pools + forced RLS + MFA/CSRF/Argon2id/Zod), `client/` (React 19 + Vite + Tailwind v4 + EN/TE + light/dark + 360px bottom tabs + sidebar).
- [x] **Plain `npm run dev`**: starts both `server` (`:4000`) and `client` (`:5173`, proxying `/api` → `:4000`) concurrently.
- [x] **PostgreSQL RLS preserved**: `database/` untouched (37 tenant tables forced RLS, append-only triggers, `platform_admin` revokes).
- [x] **Docker & CI updated**: `infra/docker/{server,client}.Dockerfile`, `infra/docker-compose.dev.yml`, `.github/workflows/ci.yml`, `lefthook.yml`, `docs/DECISIONS.md`.
- [ ] **Live DB & runtime tests**: requires Docker Desktop (`migrate`, `verify:rls`, `seed:dev`, Testcontainers, Playwright E2E, k6, ZAP, backup restore).
- [ ] **PR & merge**: requires `gh auth login`.
- [ ] **Remaining interactive UI forms & legal review** (see earlier checklist items in git history).
