---
name: review-diff
description: Use before committing or opening a pull request to audit your own git diff for bugs, security issues, duplication, and missing tests.
---

# Review Diff

1. Inspect `git status` and `git diff` (plus `git diff --staged`).
2. Check every changed file for:
   - **Correctness**: edge cases, null/undefined handling, error paths, race conditions, unintended behavior changes.
   - **Security**: missing auth/tenant (`school_id`) checks, unvalidated input, injection risks, hardcoded secrets, leaked internal errors.
   - **Duplication & unused code**: repeated helpers, dead imports/exports (run `npx knip` and `npx jscpd` when app code exists).
   - **Tests**: verify changed logic and bug fixes have targeted tests, and no existing test was weakened or skipped.
   - **Scope**: remove unrelated edits, debug logs, and leftover temp files.
3. Run the relevant formatter, linter, type check, and tests after any fix.
4. Report findings grouped by severity (`blocker`, `major`, `minor`) with file paths and line numbers.
