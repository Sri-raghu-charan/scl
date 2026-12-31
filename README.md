# scl

Production web application workspace (Next.js, NestJS, PostgreSQL).

## Setup & Tooling

Workspace rules, agent skills, pinned tooling versions, and automated quality gates are documented in [`.agents/TOOLING.md`](./.agents/TOOLING.md) and [`AGENTS.md`](./AGENTS.md).

## Workflow

1. Read `docs/PROGRESS.md` (once initialized) and `AGENTS.md` before starting work.
2. Create a feature branch from `main`.
3. Use Conventional Commits (enforced by `commitlint` + `lefthook`).
4. Open a pull request against `main` and ensure CI passes before merging.
