# School Connect — Product & Engineering Specification

> Complete build specification for **School Connect**, a production multi-school platform for rural schools in India.

## 0. Work Protocol

The session can stop at any moment because tokens run out. Everything needed to continue must already be on disk.

**On the very first run**
1. Keep a short `AGENTS.md` pointing to `docs/SPEC.md` and `docs/PROGRESS.md` (without inlining this spec or removing existing rules, CI, hooks, or skills).
2. Create `docs/PROGRESS.md` before writing any code: **Now**, **Checklist** (M0–M11, ~30-min tasks with IDs and checks, `[ ]` / `[~]` / `[x]`), **Needs owner**, and **Decisions and open questions**.
3. Show the plan and wait for approval (the only planning approval).

**For every task**
1. Mark it `[~]` and write the next action in **Now**.
2. Build it. During longer work, update **Now** after each file group.
3. Run its check. Mark `[x]` only if it passed.
4. Commit the code and `docs/PROGRESS.md` together. Push.

**On "resume", "continue", or "complete"**
1. Read `AGENTS.md` and `docs/PROGRESS.md`. Read only the spec sections the current task needs.
2. Run `git status`, `git log -10`, `git diff`, and `gh pr list`. If `docs/PROGRESS.md` and the repository disagree, trust the repository and correct the file.
3. Inspect uncommitted work and finish it. Never discard it, reset hard, or start over.
4. Continue from the first unfinished task without asking to repeat anything.

**On "status"**: report done, in progress, remaining, and blockers; change nothing.

Save tokens: do not reprint whole files, re-read the whole spec, or rewrite working code.

## 1. Git & GitHub

- Only allowed remote: `https://github.com/Sri-raghu-charan/scl`. Check `git remote -v` before the first push. Never create another repository or push elsewhere.
- `main` is protected and always deployable. One branch and pull request per milestone (e.g., `feat/m3-auth`); split large milestones into several PRs.
- Small commits in Conventional Commits format (`feat(auth): add school approval queue`); body explains why.
- Open a draft PR early. When ready, fill in: what changed, why, how it was tested with real output, UI screenshots, migration notes, security impact, known limits.
- Self-review diff, get CI green, then ask owner to merge. Squash-merge on approval.
- Never force-push, commit secrets or `.env`, or skip hooks.

## 2. Product

Multi-school platform for rural schools in India. Schools onboard, then their staff, parents, and students. All data is dynamic.

- **Parents and school** communicate both ways: management, principal, class teacher, subject teacher.
- **Teachers** post homework, enter marks, and track performance.
- **Students** see homework, marks, subject-wise trends, and previous years.
- **Parents** see the same for each child, plus fee status.
- **Management** sees student counts, class-wise performance, and feedback.
- **Platform company** runs an admin panel across schools.

**Out of scope:** online payments, attendance, transport, video, native apps, AI features. Do not add them.

## 3. Roles

| Role | Access |
|---|---|
| Super admin | Schools, counts, usage, app feedback, system logs. Never student names, marks, fees, or messages |
| School owner (chairman, correspondent) | Whole school, settings, branding, staff approval |
| Principal | Whole school, classes, exams, announcements, assign and resolve threads |
| Office admin | Import, enrolment, parent and student approval, fee records |
| Class teacher (an assignment) | Own class, all subjects; approve its parents and students |
| Subject teacher | Assigned class and subject only |
| Parent | Own linked children only |
| Student | Self only |

One person can belong to several schools. A parent can have several children. Deny by default.

## 4. Onboarding & Sign-In

1. **School registration:** school name, address, manager name, email, password. Pending until super admin approves.
2. **One signup page** for staff, teachers, parents, and students: school, designation, name, email, password, admission number for parents and students. Pending until school approves. Signing up alone grants nothing.
3. **Bulk onboarding:** CSV import with single-use activation codes.
4. **Login:** email and password. Students without email use school code and admission number, then must change password.
5. Super admin is created only by a server CLI command.
6. **Parental consent:** versioned notice accepted by a verified parent/guardian before a child's account or profile is used; record how verified; allow withdrawal. Design for India's DPDP Act and Rules. No ads, trackers, or behavioural profiling. Support data export, correction, and deletion requests.

## 5. Features

- **School setup:** academic years, classes and sections, subjects, teacher assignments, students, guardian links, logo and accent colour, year promotion that keeps history.
- **Homework:** text, due date, up to 3 photos or PDFs, per-student status. Teachers see which students and parents have opened it.
- **Exams and marks:** max marks, bulk grid with draft autosave, absent is not zero, publish step, audited edits, no overwrites between two editors. After publishing, teachers see which students and parents have viewed the results. No public ranking.
- **Fees (display only):** dues, concessions, manually recorded receipts, balance calculated, corrections by reversing entry, due date and history for parents. No pay button.
- **Communication:** threads to class teacher, subject teacher, or management with category (query, concern, feedback). States: open, seen, assigned, in progress, resolved, reopen. Seen receipts, internal notes hidden from parents, class and school announcements with read counts, in-app notifications, `tel:` call button only for numbers the school marks visible, with calling hours. A complaint about a teacher sent to management is hidden from that teacher.
- **Platform admin:** approve and suspend schools, totals, per-school active users and visits, storage, app feedback from school management with replies, audit and security events, job and system health.

## 6. Stack & Repository

Use latest stable, mutually compatible versions, verified in current docs, pinned and recorded in `docs/DECISIONS.md`.

Next.js, React, TypeScript strict, Tailwind, shadcn/ui, TanStack Query, React Hook Form, Zod, `next-intl` (English and Telugu), NestJS, PostgreSQL, Drizzle with SQL migrations, Redis, BullMQ, S3-compatible storage, Vitest, Testcontainers, Playwright, k6, Docker, Nginx, GitHub Actions, pnpm, and Turborepo.

```text
frontend/web  frontend/admin  backend/api  database/  shared/  infra/  tests/  docs/
```

## 7. Architecture

- Modular monolith, stateless API, at least 2 replicas behind Nginx, one worker.
- Same origin: web at `/`, API at `/api/v1`. Admin on its own subdomain.
- Redis holds sessions, rate limits, cache, queue, and pub-sub. Server-Sent Events (SSE) for live updates.
- `docs/ARCHITECTURE.md` must include Mermaid diagrams (system, data model, request flow), screen-to-API-to-table mapping, and scaling path with measured triggers: more API replicas, connection pooler, read replica for reports, partitioning of messages and audit logs, CDN for static files.

**Data & isolation**
- Every tenant table has `school_id`, UUIDv7 keys, timestamps, and composite foreign keys `(school_id, id)`.
- RLS enabled and forced on every tenant table. Runtime role is not owner/superuser and cannot bypass RLS.
- Each request transaction sets `app.school_id` and `app.user_id` locally from the server session, never from client input. No context returns zero rows.
- Admin uses a separate database role limited to platform tables and aggregates.
- `numeric` for money, `timestamptz` for time, `Asia/Kolkata` for display.

**API**
- OpenAPI from code, generated typed client, `problem+json` errors with request id.
- Cursor pagination, one aggregated `/me/home` per role, no N+1, no request waterfalls, idempotency keys on retryable creates.

## 8. Security

OWASP ASVS Level 2 and API Security Top 10. Argon2id; server-side sessions in `HttpOnly`, `Secure`, `SameSite` cookies; CSRF protection; MFA for super admin and school owner; permission declared on every route; validation at every boundary with unknown fields rejected; parameterised queries; rate limits per account and IP (a school may share one IP); CSP with nonces and HSTS; file type checked by content, size limits, private bucket, short signed URLs; CSV formula-injection protection; append-only audit log; no personal data or secrets in logs; no user enumeration; encrypted backups.

## 9. UI & UX

Feel: a tidy school register. Calm, clear, fast, classy. Not a generic SaaS dashboard. Use `frontend-design` skill; show home screens for **parent, teacher, and principal** before building the rest.

- Colours: ink `#17231F`, muted `#56665F`, surface `#FFFFFF`, ground `#F5F7F6`, line `#DDE4E0`, primary `#1F5C47`, attention `#B77900`, danger `#B3372F`. Light and dark. School accent adjusted to meet WCAG AA.
- Type: Anek Latin and Anek Telugu, self-hosted, body `16px` or more.
- Two brands: School Connect (company logo & name) on launch, registration, login, and signup screens; after sign-in, the school's logo and name lead with a small "School Connect" credit. Ask owner for company logo under **Needs owner**.
- Mobile first at `360px`; bottom tabs on phones, sidebar for management desktop.
- Home opens with **"Today"**: what needs this person's action.
- Ruled rows for lists. No gradients, glass effects, decorative charts, or emoji icons.
- Every screen: loading, empty, error, slow network, and no-permission states.
- Touch targets `44px`, keyboard focus visible, motion only as feedback.
- Custom 404, 500, and offline pages; metadata and Open Graph on public pages; `noindex` on private pages; installable PWA that never caches private data.

**Budgets:** parent and student first load `< 170 KB` compressed JS; LCP `< 2.5 s` on slow 4G; read API p95 `< 300 ms` with 50 schools and 25,000 students.

## 10. Production Readiness

Multi-stage non-root Docker images, dev and production Compose, one-shot migrations, health checks, graceful shutdown, TLS, structured logs, metrics, error tracking without personal data, uptime alerts, automated backups with tested restore, staging environment, rollback steps, deployment guide, runbook, privacy policy and terms pages (marked for legal review), and a short user guide in English and Telugu.

Items only the owner can supply (domain, server, email provider, keys) go under **Needs owner** in `docs/PROGRESS.md`; use an adapter for local development and keep working.

## 11. Testing

Write tests with each feature, not at the end.

- Unit and integration against real PostgreSQL and Redis. Branch coverage `90%` for auth, permissions, tenancy, marks, and fees; `80%` elsewhere.
- Playwright for every role, on Chromium, Firefox, and WebKit, phone and desktop, both languages.
- Smoke, black box, contract, accessibility (`axe`), and visual checks.
- Tenant isolation on every table and route; permission matrix including a second school; IDOR, escalation, mass assignment, injection, XSS, CSRF, session, upload, and rate-limit attacks.
- Semgrep, secret, dependency, and image scans; ZAP on local or staging.
- k6 load, stress, spike, and soak.
- Worst cases: double submit, concurrent edits, network drop, session expiry mid-form, Redis or DB restart, replica killed, worker crash mid-import, Telugu and emoji input, year rollover, parent removed or school suspended while signed in.

## 12. Milestones

| ID | Milestone | Done when |
|---|---|---|
| M0 | Repo, CI, Docker, docs, architecture | Clean clone starts with one command; CI green |
| M1 | Database, RLS, API foundation | Isolation tests pass |
| M2 | Design system and three home screens | Owner approves the look |
| M3 | Registration, signup, login, approvals, consent | All roles onboard end to end |
| M4 | School setup and CSV import | A school can be fully set up |
| M5 | Homework, exams, marks, progress | Teacher to student to parent flow works |
| M6 | Fee display | Balances correct under test |
| M7 | Communication | Message to resolution works both ways |
| M8 | Platform admin | Admin cannot read student data, proven |
| M9 | Performance, accessibility, translations, SEO | Budgets measured and met |
| M10 | Full security and QA pass | No open critical or high findings |
| M11 | Deployment, backup restore, release | Staging deployed and restore verified |

## 13. Definition of Done

A task is done only when it works through the real UI, API, and database; has tests; handles errors and permissions; works on a `360px` phone; and passes lint, types, tests, and build. No mock data outside seeds, no placeholder screens, no dead buttons, no TODO stubs, no skipped tests.

At the end write `docs/RELEASE-REPORT.md` with real command output, coverage, scan, and load results, what was not tested, and open risks. Say "not ready for real students" if any isolation, critical, or high issue is open.
