---
name: resume-work
description: Use at the start of a session or when resuming after a pause to load context from docs/PROGRESS.md and checkpoint progress before finishing.
---

# Resume Work

## Resuming

1. Run `git status`, `git branch --show-current`, and `git log -n 5 --oneline`.
2. Read `docs/PROGRESS.md` if it exists (if missing, create a brief skeleton once approved).
3. Summarize in 3-5 lines: current branch, last completed milestone, open blockers, and the single next task.
4. Confirm there are no stray uncommitted changes before starting new work.

## Checkpointing (before stopping or switching tasks)

Update `docs/PROGRESS.md` with:
- **Last updated**: ISO date + branch name
- **Completed**: concise bullet list with commit SHAs or PR links
- **In progress / Next step**: exact file paths and concrete next action
- **Verification**: commands run and pass/fail status
- **Blockers / Decisions needed**: open questions for the user

Keep `docs/PROGRESS.md` concise and factual; never record secrets or token values.
