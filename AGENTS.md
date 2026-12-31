# Workspace Rules

Read docs/PROGRESS.md before any work. Spec: docs/SPEC.md.

This repository (`https://github.com/Sri-raghu-charan/scl`) is the only allowed remote. Never create another repository, add another remote, or push elsewhere.

## Always Follow

1. **Read progress first**: Before starting any work, read `docs/PROGRESS.md` and follow the `resume-work` skill. Read only the `docs/SPEC.md` sections needed for the current task.
2. **Search before creating**: Search the codebase before adding any new component, utility, hook, service, or migration to avoid duplication.
3. **Verify library APIs**: Check Context7 MCP or current official docs before using any library API you are unsure of.
4. **Evidence before claims**: Never claim a test, build, lint, type check, or UI check passes without actually running it and observing the output.
5. **Never weaken tests**: Do not delete, skip, mock away, or loosen assertions or quality gates to make checks pass.
6. **Protect git state**: Never force-push, rewrite shared history, discard uncommitted changes, or skip hooks. Use one branch and PR per milestone (`main` is protected).
7. **Ask before destructive actions**: Confirm with the user before deleting data, dropping tables, resetting branches, modifying system settings, or running destructive commands.
8. **No secrets in repo**: Never commit tokens, `.env` files, or credentials. Store MCP tokens only in `~/.gemini/config/mcp_config.json`.
9. **Scoped conventions**: Follow `.agents/rules/frontend.md`, `.agents/rules/backend.md`, and `.agents/rules/database.md` when touching those folders.
10. **Quality & scope**: No mock data outside seeds, no placeholder screens, no dead buttons, no TODO stubs, no skipped tests. Out of scope: online payments, attendance, transport, video, native apps, AI features.
11. **Checkpoint continuously**: Mark tasks `[~]` when starting, update **Now** after each file group, mark `[x]` only when verified, and commit code with `docs/PROGRESS.md`.
12. **Backend module boundaries**: Every module in `backend/api/src/modules/<name>/` keeps `<name>.module.ts`, controller, service, repository, `dto/`, policy, and tests. No module reaches into another module's repository.
13. **Tenant & security defaults**: Deny by default; force RLS with `school_id` on every tenant table; never take tenant context from client input; never leak PII or secrets in logs; no super-admin access to student data.
