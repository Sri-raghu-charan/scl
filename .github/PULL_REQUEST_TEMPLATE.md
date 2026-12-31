## Summary

<!-- What changed and why? -->

## Type of Change

- [ ] `feat` (new feature)
- [ ] `fix` (bug fix)
- [ ] `refactor` (code restructuring without behavior change)
- [ ] `docs` / `chore` / `test` / `ci`

## Checklist

- [ ] Searched codebase first to avoid duplicating existing components/helpers
- [ ] Conventional Commit title and messages
- [ ] Tests added/updated and passing (no weakened or skipped assertions)
- [ ] UI changes verified with `ui-quality-gate` (360px + desktop, light + dark, states, console, keyboard)
- [ ] Database changes follow `safe-migration` (`school_id`, forced RLS, indexes, isolation test)
- [ ] Self-reviewed diff with `review-diff`
- [ ] Updated `docs/PROGRESS.md`
- [ ] No secrets, tokens, or `.env` files committed
