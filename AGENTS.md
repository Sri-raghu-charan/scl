# Workspace Rules

This repository (`https://github.com/Sri-raghu-charan/scl`) is the only allowed remote. Never create another repository, add another remote, or push elsewhere.

## Always Follow

1. **Read progress first**: Before starting any work, read `docs/PROGRESS.md` (if present) and follow the `resume-work` skill.
2. **Search before creating**: Search the codebase before adding any new component, utility, hook, service, or migration to avoid duplication.
3. **Verify library APIs**: Check Context7 MCP before using any library API you are unsure of.
4. **Evidence before claims**: Never claim a test, build, lint, type check, or UI check passes without actually running it and observing the output.
5. **Never weaken tests**: Do not delete, skip, mock away, or loosen assertions or quality gates to make checks pass.
6. **Protect git state**: Never force-push, rewrite shared history, or discard uncommitted changes.
7. **Ask before destructive actions**: Confirm with the user before deleting data, dropping tables, resetting branches, modifying system settings, or running destructive commands.
8. **No secrets in repo**: Never commit tokens, `.env` files, or credentials. Store MCP tokens only in `~/.gemini/config/mcp_config.json`.
9. **Scoped conventions**: Follow `.agents/rules/frontend.md`, `.agents/rules/backend.md`, and `.agents/rules/database.md` when touching those folders.
