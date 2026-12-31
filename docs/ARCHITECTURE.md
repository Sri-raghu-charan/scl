# School Connect — Architecture

> Specification reference: [docs/SPEC.md](./SPEC.md) · Versions & ADRs: [docs/DECISIONS.md](./DECISIONS.md)

## 1. System Diagram

Modular monolith, stateless API (`>= 2` replicas behind Nginx), one dedicated BullMQ worker, same-origin web (`/` + `/api/v1`), and platform admin on its own subdomain (`admin.<domain>`).

```mermaid
flowchart TB
  subgraph Clients
    Phone["Mobile Browser / PWA (360px+)"]
    Desktop["Desktop Browser"]
    AdminUI["Platform Admin Browser"]
  end

  subgraph Edge["Edge / Reverse Proxy"]
    Nginx["Nginx (TLS, HSTS, CSP nonces, rate-limit edge)"]
  end

  subgraph App["Application Tier (Docker, Non-Root)"]
    Web["frontend/web (Next.js App Router, / )"]
    Admin["frontend/admin (Next.js App Router, admin subdomain)"]
    API1["backend/api replica 1 (NestJS, /api/v1)"]
    API2["backend/api replica 2 (NestJS, /api/v1)"]
    Worker["backend/api worker mode (BullMQ)"]
  end

  subgraph Data["Data & Messaging Tier"]
    PG[("PostgreSQL (RLS forced, app_user & platform_admin roles)")]
    Redis[("Redis (sessions, rate limits, cache, BullMQ, pub/sub)")]
    S3[("S3-Compatible Storage (private bucket, signed URLs)")]
    SMTP["Transactional Email Adapter (Mailpit locally)"]
  end

  Phone --> Nginx
  Desktop --> Nginx
  AdminUI --> Nginx

  Nginx -->|"/"| Web
  Nginx -->|"/api/v1"| API1
  Nginx -->|"/api/v1"| API2
  Nginx -->|"admin.<domain>"| Admin
  Nginx -->|"admin.<domain>/api/v1/admin"| API1

  Web -->|"SSR / RSC"| API1
  Admin -->|"SSR / RSC"| API2

  API1 --> PG
  API2 --> PG
  Worker --> PG

  API1 --> Redis
  API2 --> Redis
  Worker --> Redis

  API1 --> S3
  API2 --> S3
  Worker --> S3
  Worker --> SMTP
```

## 2. Core Data Model (ER Diagram)

Every tenant-scoped table carries `school_id` (`NOT NULL`), a UUIDv7 primary key, `created_at`/`updated_at` (`timestamptz`), composite foreign keys `(school_id, id)`, and **forced Row-Level Security**.

```mermaid
erDiagram
  SCHOOLS ||--o{ SCHOOL_MEMBERSHIPS : has
  USERS ||--o{ SCHOOL_MEMBERSHIPS : belongs
  SCHOOLS ||--o{ ACADEMIC_YEARS : defines
  SCHOOLS ||--o{ CLASSES : defines
  CLASSES ||--o{ SECTIONS : splits
  SCHOOLS ||--o{ SUBJECTS : defines
  SCHOOLS ||--o{ STUDENTS : enrols
  STUDENTS ||--o{ ENROLMENTS : yearly
  ACADEMIC_YEARS ||--o{ ENROLMENTS : scopes
  SECTIONS ||--o{ ENROLMENTS : places
  USERS ||--o{ GUARDIAN_LINKS : parent
  STUDENTS ||--o{ GUARDIAN_LINKS : child
  STUDENTS ||--o{ PARENTAL_CONSENTS : requires
  SCHOOLS ||--o{ TEACHER_ASSIGNMENTS : assigns
  USERS ||--o{ TEACHER_ASSIGNMENTS : teacher
  SECTIONS ||--o{ HOMEWORK : receives
  HOMEWORK ||--o{ HOMEWORK_ATTACHMENTS : attaches
  HOMEWORK ||--o{ HOMEWORK_STUDENT_STATUS : tracks
  HOMEWORK ||--o{ HOMEWORK_VIEWS : receipts
  SCHOOLS ||--o{ EXAMS : schedules
  EXAMS ||--o{ EXAM_SUBJECTS : includes
  EXAM_SUBJECTS ||--o{ MARKS : records
  MARKS ||--o{ MARK_AUDIT_LOGS : audits
  STUDENTS ||--o{ STUDENT_FEE_LEDGER : billed
  SCHOOLS ||--o{ THREADS : scopes
  THREADS ||--o{ THREAD_MESSAGES : contains
  THREADS ||--o{ THREAD_INTERNAL_NOTES : private_staff
  THREADS ||--o{ THREAD_SEEN_RECEIPTS : receipts
  SCHOOLS ||--o{ ANNOUNCEMENTS : broadcasts
  SCHOOLS ||--o{ AUDIT_LOGS : logs

  SCHOOLS {
    uuid id PK
    text code UK
    text name
    text status
    timestamptz created_at
  }
  USERS {
    uuid id PK
    text email UK
    text full_name
    text status
  }
  SCHOOL_MEMBERSHIPS {
    uuid school_id PK,FK
    uuid id PK
    uuid user_id FK
    text role
    text status
  }
  STUDENTS {
    uuid school_id PK,FK
    uuid id PK
    text admission_no
    text full_name
    text status
  }
  MARKS {
    uuid school_id PK,FK
    uuid id PK
    uuid exam_subject_id FK
    uuid student_id FK
    numeric score
    bool is_absent
    int version
  }
  STUDENT_FEE_LEDGER {
    uuid school_id PK,FK
    uuid id PK
    uuid student_id FK
    text entry_type
    numeric amount
    uuid reverses_entry_id FK
  }
  THREADS {
    uuid school_id PK,FK
    uuid id PK
    text category
    text target_type
    text status
    uuid subject_teacher_hidden_id
  }
```

## 3. Request Flow (Authenticated Tenant Request & SSE)

```mermaid
sequenceDiagram
  autonumber
  actor User as Parent / Teacher / Principal
  participant Nginx as Nginx Proxy
  participant API as NestJS API Replica
  participant Redis as Redis (Session & Limits)
  participant PG as PostgreSQL (app_user, RLS forced)

  User->>Nginx: HTTPS GET /api/v1/me/home (HttpOnly session cookie)
  Nginx->>API: Forward + X-Request-Id
  API->>Redis: Rate limit check (account + IP) & load session
  Redis-->>API: session { userId, schoolId, role, mfaVerified }
  API->>API: Validate CSRF (on mutations), route permission guard & Zod DTO
  API->>PG: BEGIN
  API->>PG: SELECT set_config('app.school_id', $1, true), set_config('app.user_id', $2, true)
  API->>PG: Execute parameterized Drizzle query (RLS enforced)
  PG-->>API: Only rows matching active school_id and policy
  API->>PG: COMMIT
  API-->>Nginx: 200 JSON (or application/problem+json on error) + X-Request-Id
  Nginx-->>User: Response (Cache-Control: private, no-store)
```

For real-time updates (notifications, thread replies, homework/result receipts), API replicas publish compact non-PII event IDs to Redis pub/sub (`scl:events:<schoolId>:<userId>`), and authenticated SSE streams deliver them so clients refetch authorized data over normal RLS-protected endpoints.

## 4. Database Role Separation

| Role | Privileges | Purpose |
|---|---|---|
| `migration_owner` | DDL on schema, table owner | One-shot SQL migrations only; never used at runtime |
| `app_user` | `SELECT/INSERT/UPDATE/DELETE` on tenant & auth tables (append-only tables: `SELECT/INSERT` only); `rolsuper=false`, `rolbypassrls=false` | Web/API/Worker runtime; RLS always forced |
| `platform_admin` | `SELECT/UPDATE` on `schools` status, `app_feedback`, `platform_audit_logs`, `system_settings`, anonymized aggregate views; **NO SELECT** on `students`, `marks`, `student_fee_ledger`, `thread_messages`, `thread_internal_notes` | Platform admin API & console only |

## 5. Screen → API → Table Mapping

| Screen | Primary Route | API Endpoints (`/api/v1/...`) | Primary Tables |
|---|---|---|---|
| Launch / Welcome | `/` | Public metadata only | — |
| School Registration | `/register-school` | `POST /onboarding/school-registrations` | `school_registrations` |
| Unified Signup | `/signup` | `GET /public/schools`, `POST /onboarding/signups` | `schools`, `signup_requests` |
| Login (Email / Admission No) | `/login` | `POST /auth/login`, `POST /auth/student-login`, `POST /auth/password/change` | `users`, `password_credentials`, `student_login_credentials`, `sessions` (Redis) |
| MFA Setup / Challenge | `/mfa` | `POST /auth/mfa/enroll`, `POST /auth/mfa/verify` | `mfa_totp`, `audit_logs` |
| Pending Approval Status | `/pending` | `GET /me/status` | `school_registrations`, `signup_requests` |
| Parental Consent & DPDP | `/consent`, `/privacy-requests` | `GET /consent/current`, `POST /consent/accept`, `POST /consent/withdraw`, `POST /dpdp/requests` | `consent_versions`, `parental_consents`, `dpdp_requests` |
| Parent Home ("Today") | `/home` | `GET /me/home` | `enrolments`, `homework`, `homework_student_status`, `exams`, `marks`, `student_fee_ledger`, `threads`, `notifications` |
| Teacher Home ("Today") | `/home` | `GET /me/home` | `teacher_assignments`, `homework`, `homework_views`, `exams`, `marks`, `threads`, `signup_requests` |
| Principal / Owner Home | `/home` | `GET /me/home` | `school_memberships`, `students`, `exams`, `marks`, `student_fee_ledger`, `threads`, `signup_requests` |
| Approval Queues | `/approvals` | `GET /approvals`, `POST /approvals/:id/approve`, `POST /approvals/:id/reject` | `signup_requests`, `school_memberships`, `students`, `guardian_links`, `audit_logs` |
| School Setup & Branding | `/school/setup` | `/school/years`, `/school/classes`, `/school/sections`, `/school/subjects`, `/school/assignments`, `/school/branding`, `/school/promote` | `academic_years`, `classes`, `sections`, `subjects`, `teacher_assignments`, `school_branding`, `enrolments` |
| Students & Guardians | `/students` | `GET/POST /students`, `GET/PATCH /students/:id`, `POST /students/:id/guardians` | `students`, `enrolments`, `guardian_links` |
| Bulk CSV Import | `/school/imports` | `POST /imports`, `GET /imports/:id`, `GET /imports/:id/errors` | `import_jobs`, `import_rows`, `activation_codes`, `students` |
| Homework List & Detail | `/homework`, `/homework/:id` | `GET/POST /homework`, `GET /homework/:id`, `POST /homework/:id/open`, `PATCH /homework/:id/status`, `GET /attachments/:id/url` | `homework`, `homework_attachments`, `homework_student_status`, `homework_views` |
| Exams & Bulk Marks Grid | `/exams`, `/exams/:id/marks` | `GET/POST /exams`, `GET /exams/:id/marks`, `PUT /exams/:id/marks/draft`, `POST /exams/:id/publish`, `PATCH /marks/:id` | `exams`, `exam_subjects`, `marks`, `mark_audit_logs`, `result_views` |
| Progress & Previous Years | `/progress` | `GET /students/:id/progress` | `academic_years`, `enrolments`, `exams`, `exam_subjects`, `marks` |
| Fee Display & Ledger | `/fees` | `GET /fees/students/:id`, `POST /fees/entries`, `POST /fees/entries/:id/reverse`, `GET /fees/summary` | `fee_structures`, `student_fee_ledger`, `fee_due_dates` |
| Messages / Threads | `/messages`, `/messages/:id` | `GET/POST /threads`, `GET /threads/:id`, `POST /threads/:id/messages`, `POST /threads/:id/notes`, `PATCH /threads/:id/status`, `POST /threads/:id/seen` | `threads`, `thread_messages`, `thread_internal_notes`, `thread_seen_receipts` |
| Announcements & Calls | `/announcements`, `/contacts` | `GET/POST /announcements`, `POST /announcements/:id/read`, `GET/PUT /school/contacts` | `announcements`, `announcement_reads`, `school_call_contacts` |
| Notifications & Live Stream | Header drawer | `GET /notifications`, `POST /notifications/:id/read`, `GET /events/stream` | `notifications`, Redis pub/sub |
| Platform Admin Console | `admin.<domain>/*` | `/api/v1/admin/schools`, `/admin/metrics`, `/admin/feedback`, `/admin/audit`, `/admin/health` | `schools`, `school_registrations`, `app_feedback`, `platform_audit_logs`, aggregate views |
| Legal & Guide Pages | `/privacy`, `/terms`, `/guide` | Static / next-intl pages | — |

## 6. Scaling Path & Measured Triggers

Never optimize blindly. Advance each step only when its measured trigger is crossed:

| Step | Change | Measured Trigger |
|---|---|---|
| 1. More API replicas | Scale stateless `backend/api` containers horizontally (`2 -> 4 -> N`) behind Nginx | API CPU sustained `> 70%`, event-loop lag `> 100 ms`, or read p95 `> 250 ms` for 10 min under normal load |
| 2. Connection pooler | Place PgBouncer (transaction pooling mode) in front of PostgreSQL | Active DB connections `> 70%` of `max_connections` or connection wait time `> 20 ms` (ensure `SET LOCAL` stays transaction-scoped) |
| 3. Read replica for reports | Route management analytics, aggregate summaries, and export queries to a streaming read replica | Report queries push primary CPU `> 65%` or cause OLTP marks/homework p95 to exceed `300 ms` |
| 4. Table partitioning | Partition `thread_messages`, `audit_logs`, and `platform_audit_logs` by month (`RANGE (created_at)`) | Any single table exceeds `~50M` rows or `20 GB`, or vacuum/index bloat slows writes beyond SLA |
| 5. CDN for static assets | Serve Next.js static bundles (`/_next/static/*`), self-hosted fonts, and public brand assets via CDN | Origin egress or rural slow-4G LCP approaches `2.5 s` (private API responses and signed document downloads stay uncached / private) |
