---
name: ship-milestone
description: Use when a milestone or task is ready to commit, push, open a pull request, and verify CI checks on GitHub.
---

# Ship Milestone

## Steps

1. Confirm `git remote -v` points only to `https://github.com/Sri-raghu-charan/scl.git`.
2. Verify you are on a feature branch (not `main`). If on `main`, create one: `git checkout -b <type>/<short-name>`.
3. Review staged changes with the `review-diff` skill.
4. Stage intended files only (`git add <paths>`) — never commit `.env`, secrets, or unrelated files.
5. Commit using Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`). Let `lefthook`, `commitlint`, and `gitleaks` run — never pass `--no-verify`.
6. Push the branch: `git push -u origin <branch>`.
7. Open a pull request against `main` using the PR template (`gh pr create --fill` or GitHub MCP).
8. Check CI status (`gh pr checks <number>` or GitHub MCP) and fix any failures before reporting completion.
9. Update `docs/PROGRESS.md` with the PR link and status.
