# Workspace Tooling & Pinned Versions

> Never store secrets or tokens in this file or anywhere in this repository.
> MCP tokens belong only in `~/.gemini/config/mcp_config.json`.

## Core Tools (Local Machine)

| Tool | Version | Notes |
| --- | --- | --- |
| `git` | `2.51.0.windows.1` | Local VCS |
| `node` | `v22.17.0` | Current LTS is `v26.15.1` (Lithium); `skills@1.13.1` warns `>=22.20.0` |
| `npm` / `npx` | `10.9.2` | Root tooling package manager |
| `python` | `3.12.10` | Available locally |
| `gh` (GitHub CLI) | `2.108.0` | Installed via `winget` (`GitHub.cli`) |
| `gitleaks` | `8.30.1` | Installed via `winget` (`Gitleaks.Gitleaks`) |
| Google Chrome | `159.0.8154.113` | Used by Chrome DevTools MCP |
| Docker Desktop | Not installed | Required later for local PostgreSQL |

## MCP Servers (`~/.gemini/config/mcp_config.json`)

| Server | Source / Endpoint | Version / Pinned Config | Enabled by Default |
| --- | --- | --- | --- |
| `github` | `https://api.githubcopilot.com/mcp/` | `serverUrl`, `X-MCP-Toolsets: repos,issues,pull_requests,actions`, Bearer PAT placeholder | Yes (needs user PAT) |
| `context7` | `https://mcp.context7.com/mcp` | `serverUrl` | Yes |
| `chrome-devtools` | `chrome-devtools-mcp` | `1.17.0` (`--no-usage-statistics`, `enabledTools` capped at 16/38 UI tools) | Yes |
| `playwright` | `@playwright/mcp` | `0.0.88` | No (`disabled: true`; enable only for testing) |
| `shadcn` | `shadcn` | `4.24.1` (`mcp`, 7 tools) | Yes |
| `stitch` | `https://stitch.googleapis.com/mcp` | Skipped (optional; not approved) | No |

> Measured enabled MCP tool count before GitHub PAT: `2` (`context7`) + `7` (`shadcn`) + `16` (`chrome-devtools`) = **25 tools** (`24` tools of headroom under the `50`-tool target for GitHub).

## External Skills (`.agents/skills/`)

Installed via `npx -y skills@1.13.1 add <owner/repo> --skill <name> -a antigravity -y`.

| Source Repo | Pinned Commit SHA | Skills Installed | Audit Notes |
| --- | --- | --- | --- |
| `anthropics/skills` | `719bc4d770751e89b8937629f83a2f87bcdef070` | `frontend-design` | Docs only; no scripts |
| `vercel-labs/agent-skills` | `18e8440f8e9eebe072fe1617bf19af957e942a97` | `vercel-react-best-practices`, `web-design-guidelines` | `web-design-guidelines` bundles `references/command.md` locally (says do not fetch from network); optional manual update section mentions `curl` |
| `obra/superpowers` | `522986dabe61efd8bee711a6ffe30df679cf6195` | `writing-plans`, `test-driven-development`, `systematic-debugging`, `verification-before-completion`, `requesting-code-review` | `systematic-debugging/find-polluter.sh` runs `npm test` locally; no network or secret reads |
| `supabase/agent-skills` | `c9be0e931b7930f7d02126d04774d904c381e7d7` | `supabase-postgres-best-practices` | General Postgres & RLS advice only (this project does not use Supabase) |
| `trailofbits/skills` | `c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5` | `sharp-edges`, `differential-review`, `constant-time-analysis`, `supply-chain-risk-auditor`, `semgrep` | `supply-chain-risk-auditor/scripts/sources.py` calls expected registries (`api.osv.dev`, `registry.npmjs.org`, `api.npmjs.org`, `pypi.org`, `proxy.golang.org`); `semgrep/scripts/run-scans.sh` runs local `semgrep --metrics=off` |

## Project Skills (`.agents/skills/`)

- `resume-work` — checkpoint & resume protocol based on `docs/PROGRESS.md`
- `ship-milestone` — branch, Conventional Commits, push, PR, CI check
- `review-diff` — self-review diff for bugs, security, duplication, and tests
- `ui-quality-gate` — 360px/desktop, light/dark, screenshots, console, contrast, keyboard, states
- `safe-migration` — `school_id`, forced RLS, indexes, and tenant-isolation test

## Quality Gate Packages (`package.json`)

| Package | Version | Purpose |
| --- | --- | --- |
| `lefthook` | `2.3.3` | Pre-commit and commit-msg git hooks |
| `@commitlint/cli` | `21.3.0` | Enforce Conventional Commits |
| `@commitlint/config-conventional` | `21.3.0` | Conventional Commits preset |
| `knip` | `6.59.0` | Unused files, exports, and dependencies |
| `jscpd` | `5.5.0` | Duplicate code detection |
| `prettier` | `3.10.3` | Code formatting check |
| `skills` (via `npx`) | `1.13.1` | External skills installer |
