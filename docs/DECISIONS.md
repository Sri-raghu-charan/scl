# Architecture & Stack Decisions (PERN)

School Connect runs on the **PERN** stack (**PostgreSQL + Express + React + Node.js**) with **plain `npm`** scripts on branch `feat/pern-stack`.
*(The earlier Next.js + NestJS + pnpm version remains preserved on branch `feat/m0-foundation`.)*

| Layer | Technology | Pinned Version |
| --- | --- | --- |
| Database | PostgreSQL (forced RLS on 37 tenant tables, dual `app_user` / `platform_admin` roles) | `17-alpine` (`pg@8.23.1`) |
| Backend | Express + Node.js + TypeScript | `express@5.1.0`, `argon2@0.45.3`, `helmet@8.1.0`, `otpauth@9.6.0`, `pino@10.4.0`, `zod@4.6.7` |
| Frontend | React + Vite + Tailwind CSS v4 + React Router + TanStack Query | `react@19.1.0`, `vite@6.3.5`, `tailwindcss@4.1.8`, `react-router-dom@7.6.0`, `@tanstack/react-query@5.109.0` |
| Fonts | Self-hosted Anek Latin & Anek Telugu | `6.0.2` / `6.0.0` |
| Shared | `@scl/shared` (UUIDv7, IST dates, WCAG AA accent adjuster, CSV safety, paisa fee math, Zod schemas) | `0.1.0` |
| Testing | Vitest + Playwright + k6 | `vitest@5.1.2`, `@playwright/test@1.66.1` |
| Tooling | Plain `npm`, `concurrently`, Prettier, Lefthook, Commitlint, Gitleaks | `concurrently@9.1.2`, `lefthook@2.3.3`, `gitleaks@8.30.1` |

## Key Notes
1. **PostgreSQL forced RLS preserved**: Every tenant table still enforces `ENABLE` + `FORCE ROW LEVEL SECURITY` scoped by transaction-local `app.school_id`.
2. **In-memory session store for local dev**: `server/src/lib/security.ts` keeps sessions in memory for fast single-node dev; swap for Redis when running multiple API replicas in production.
3. **Plain `npm run dev`**: Starts both Express (`http://localhost:4000`) and Vite React (`http://localhost:5173`, proxying `/api` to `:4000`).
