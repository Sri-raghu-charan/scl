import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { z } from "zod";
import {
  adjustAccentForAa,
  calculateFeeBalancePaisa,
  createFeeEntrySchema,
  createThreadSchema,
  fromPaisa,
  hexColorSchema,
  markEntrySchema,
  SCHOOL_ROLES,
  updateThreadStatusSchema,
  uuidSchema,
  uuidv7,
} from "@scl/shared";
import { withAdminTx, withTenantTx } from "../db/pools.js";
import { sessionStore } from "../lib/security.js";
import { HttpError, requireAuth, validateBody } from "../middleware/core.js";

export const apiRouter = Router();

const wrap =
  (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };

// ============================================================================
// HOME ("Today") + SCHOOL BRANDING
// ============================================================================
apiRouter.get(
  "/me/home",
  requireAuth(SCHOOL_ROLES),
  wrap(async (req, res) => {
    const s = req.session!;
    const data = await withTenantTx(
      { schoolId: s.schoolId!, userId: s.userId },
      async (c) => {
        const sch = await c.query<{
          id: string;
          code: string;
          name: string;
          accent_color: string | null;
        }>(
          `SELECT s.id, s.code, s.name, sb.accent_color FROM schools s
         LEFT JOIN school_branding sb ON sb.school_id = s.id WHERE s.id = $1`,
          [s.schoolId],
        );
        const counts = await c.query(
          `SELECT
           (SELECT COUNT(*) FROM students WHERE status = 'active')::text AS students,
           (SELECT COUNT(*) FROM signup_requests WHERE status = 'pending')::text AS pending_approvals,
           (SELECT COUNT(*) FROM threads WHERE status IN ('open', 'seen', 'assigned', 'in_progress', 'reopened'))::text AS open_threads,
           (SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND read_at IS NULL)::text AS unread_notifications,
           (SELECT COUNT(*) FROM homework WHERE status = 'published' AND due_date >= CURRENT_DATE)::text AS upcoming_homework`,
          [s.userId],
        );
        const school = sch.rows[0];
        if (!school) throw new HttpError(404, "NOT_FOUND", "School not found");
        return {
          school: {
            ...school,
            accentLightAa: adjustAccentForAa(
              school.accent_color ?? "#1F5C47",
              "#FFFFFF",
            ),
            accentDarkAa: adjustAccentForAa(
              school.accent_color ?? "#1F5C47",
              "#111715",
            ),
          },
          role: s.role,
          counts: counts.rows[0],
        };
      },
    );
    res.json(data);
  }),
);

apiRouter.put(
  "/school/branding",
  requireAuth(["school_owner", "principal"]),
  validateBody(
    z
      .object({
        accentColor: hexColorSchema,
        tagline: z.string().trim().max(120).optional(),
      })
      .strict(),
  ),
  wrap(async (req, res) => {
    const s = req.session!;
    const { accentColor, tagline } = req.body as {
      accentColor: string;
      tagline?: string;
    };
    const normalized = adjustAccentForAa(accentColor, "#FFFFFF");
    await withTenantTx(
      { schoolId: s.schoolId!, userId: s.userId },
      async (c) => {
        await c.query(
          `INSERT INTO school_branding (school_id, accent_color, tagline) VALUES ($1, $2, $3)
         ON CONFLICT (school_id) DO UPDATE SET accent_color = EXCLUDED.accent_color, tagline = COALESCE(EXCLUDED.tagline, school_branding.tagline), updated_at = now()`,
          [s.schoolId, normalized, tagline ?? null],
        );
      },
    );
    res.json({ accentColor: normalized, tagline: tagline ?? null });
  }),
);

// ============================================================================
// APPROVALS
// ============================================================================
apiRouter.get(
  "/approvals",
  requireAuth(["school_owner", "principal", "office_admin", "teacher"]),
  wrap(async (req, res) => {
    const s = req.session!;
    const rows = await withTenantTx(
      { schoolId: s.schoolId!, userId: s.userId },
      async (c) => {
        const r = await c.query(
          `SELECT id, designation, full_name, admission_no, status, created_at
         FROM signup_requests WHERE status = 'pending' ORDER BY created_at ASC LIMIT 100`,
        );
        return r.rows;
      },
    );
    res.json(rows);
  }),
);

// ============================================================================
// HOMEWORK
// ============================================================================
apiRouter.get(
  "/homework",
  requireAuth(SCHOOL_ROLES),
  wrap(async (req, res) => {
    const s = req.session!;
    const rows = await withTenantTx(
      { schoolId: s.schoolId!, userId: s.userId },
      async (c) => {
        const r = await c.query(
          `SELECT h.id, h.title, h.instructions, h.due_date, h.status, sub.name_en AS subject_name,
                (SELECT COUNT(*) FROM homework_attachments a WHERE a.school_id = h.school_id AND a.homework_id = h.id)::int AS attachment_count,
                (SELECT COUNT(*) FROM homework_views v WHERE v.school_id = h.school_id AND v.homework_id = h.id)::int AS view_count
         FROM homework h JOIN subjects sub ON sub.school_id = h.school_id AND sub.id = h.subject_id
         ORDER BY h.due_date DESC LIMIT 50`,
        );
        return r.rows;
      },
    );
    res.json(rows);
  }),
);

// ============================================================================
// MARKS (absent != zero, optimistic locking, immutable audit log)
// ============================================================================
apiRouter.put(
  "/exams/marks/draft",
  requireAuth(["teacher", "principal"]),
  validateBody(
    z
      .object({
        examSubjectId: uuidSchema,
        entries: z.array(markEntrySchema).min(1).max(200),
      })
      .strict(),
  ),
  wrap(async (req, res) => {
    const s = req.session!;
    const { examSubjectId, entries } = req.body as {
      examSubjectId: string;
      entries: Array<{
        studentId: string;
        score: number | null;
        isAbsent: boolean;
        version: number;
      }>;
    };
    await withTenantTx(
      { schoolId: s.schoolId!, userId: s.userId },
      async (c) => {
        for (const e of entries) {
          const cur = await c.query<{
            id: string;
            score: string | null;
            is_absent: boolean;
            version: number;
          }>(
            `SELECT id, score, is_absent, version FROM marks WHERE exam_subject_id = $1 AND student_id = $2 FOR UPDATE`,
            [examSubjectId, e.studentId],
          );
          const prev = cur.rows[0];
          if (!prev) {
            const mid = uuidv7();
            await c.query(
              `INSERT INTO marks (id, school_id, exam_subject_id, student_id, score, is_absent, is_draft, version, entered_by_user_id)
             VALUES ($1, $2, $3, $4, $5, $6, true, 1, $7)`,
              [
                mid,
                s.schoolId,
                examSubjectId,
                e.studentId,
                e.score,
                e.isAbsent,
                s.userId,
              ],
            );
            await c.query(
              `INSERT INTO mark_audit_logs (id, school_id, mark_id, actor_user_id, new_score, new_is_absent, reason)
             VALUES ($1, $2, $3, $4, $5, $6, 'Initial draft')`,
              [uuidv7(), s.schoolId, mid, s.userId, e.score, e.isAbsent],
            );
          } else {
            if (prev.version !== e.version) {
              throw new HttpError(
                409,
                "MARKS_VERSION_CONFLICT",
                "Marks were modified by another editor",
              );
            }
            await c.query(
              `UPDATE marks SET score = $2, is_absent = $3, version = version + 1, updated_at = now() WHERE id = $1`,
              [prev.id, e.score, e.isAbsent],
            );
            await c.query(
              `INSERT INTO mark_audit_logs (id, school_id, mark_id, actor_user_id, previous_score, previous_is_absent, new_score, new_is_absent, reason)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Updated draft')`,
              [
                uuidv7(),
                s.schoolId,
                prev.id,
                s.userId,
                prev.score,
                prev.is_absent,
                e.score,
                e.isAbsent,
              ],
            );
          }
        }
      },
    );
    res.json({ saved: entries.length });
  }),
);

// ============================================================================
// FEES (display only — append-only ledger, NO payment endpoints)
// ============================================================================
apiRouter.get(
  "/fees/summary",
  requireAuth(["school_owner", "principal", "office_admin"]),
  wrap(async (req, res) => {
    const s = req.session!;
    const rows = await withTenantTx(
      { schoolId: s.schoolId!, userId: s.userId },
      async (c) => {
        const r = await c.query(
          `SELECT entry_type, COALESCE(SUM(amount), 0)::text AS total FROM student_fee_ledger GROUP BY entry_type`,
        );
        return r.rows;
      },
    );
    res.json(rows);
  }),
);

apiRouter.get(
  "/fees/students/:id",
  requireAuth([
    "school_owner",
    "principal",
    "office_admin",
    "parent",
    "student",
  ]),
  wrap(async (req, res) => {
    const s = req.session!;
    const studentId = String(req.params.id);
    const result = await withTenantTx(
      { schoolId: s.schoolId!, userId: s.userId },
      async (c) => {
        const r = await c.query<{
          id: string;
          entry_type: "due" | "concession" | "receipt" | "reversal";
          amount: string;
          description: string;
          receipt_no: string | null;
          due_date: string | null;
          reverses_entry_type: "due" | "concession" | "receipt" | null;
          created_at: Date;
        }>(
          `SELECT l.id, l.entry_type, l.amount::text, l.description, l.receipt_no, l.due_date::text,
                orig.entry_type AS reverses_entry_type, l.created_at
         FROM student_fee_ledger l
         LEFT JOIN student_fee_ledger orig ON orig.school_id = l.school_id AND orig.id = l.reverses_entry_id
         WHERE l.student_id = $1 ORDER BY l.created_at ASC`,
          [studentId],
        );
        const balance = fromPaisa(
          calculateFeeBalancePaisa(
            r.rows.map((x) => ({
              entryType: x.entry_type,
              amount: x.amount,
              reversesEntryType: x.reverses_entry_type,
            })),
          ),
        );
        return { studentId, balance, entries: r.rows };
      },
    );
    res.json(result);
  }),
);

apiRouter.post(
  "/fees/entries",
  requireAuth(["school_owner", "principal", "office_admin"]),
  validateBody(createFeeEntrySchema),
  wrap(async (req, res) => {
    const s = req.session!;
    const b = req.body as z.infer<typeof createFeeEntrySchema>;
    const id = uuidv7();
    const idem =
      typeof req.headers["idempotency-key"] === "string"
        ? req.headers["idempotency-key"]
        : null;
    await withTenantTx(
      { schoolId: s.schoolId!, userId: s.userId },
      async (c) => {
        await c.query(
          `INSERT INTO student_fee_ledger (id, school_id, student_id, academic_year_id, entry_type, amount, description, receipt_no, due_date, reverses_entry_id, idempotency_key, recorded_by_user_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (school_id, idempotency_key) DO NOTHING`,
          [
            id,
            s.schoolId,
            b.studentId,
            b.academicYearId,
            b.entryType,
            b.amount,
            b.description,
            b.receiptNo ?? null,
            b.dueDate ?? null,
            b.reversesEntryId ?? null,
            idem,
            s.userId,
          ],
        );
      },
    );
    res.status(201).json({ id, ...b });
  }),
);

// ============================================================================
// COMMUNICATION (hides complaints about a teacher from that teacher)
// ============================================================================
apiRouter.get(
  "/threads",
  requireAuth(SCHOOL_ROLES),
  wrap(async (req, res) => {
    const s = req.session!;
    const rows = await withTenantTx(
      { schoolId: s.schoolId!, userId: s.userId },
      async (c) => {
        const r = await c.query(
          `SELECT id, category, target_type, subject, status, last_message_at
         FROM threads
         WHERE (about_teacher_user_id IS NULL OR about_teacher_user_id <> $1)
           AND (
             $2 IN ('school_owner', 'principal', 'office_admin')
             OR created_by_user_id = $1 OR target_user_id = $1 OR assigned_to_user_id = $1
           )
         ORDER BY last_message_at DESC LIMIT 50`,
          [s.userId, s.role],
        );
        return r.rows;
      },
    );
    res.json(rows);
  }),
);

apiRouter.post(
  "/threads",
  requireAuth(SCHOOL_ROLES),
  validateBody(createThreadSchema),
  wrap(async (req, res) => {
    const s = req.session!;
    const b = req.body as z.infer<typeof createThreadSchema>;
    const threadId = uuidv7();
    await withTenantTx(
      { schoolId: s.schoolId!, userId: s.userId },
      async (c) => {
        await c.query(
          `INSERT INTO threads (id, school_id, student_id, created_by_user_id, target_type, target_user_id, about_teacher_user_id, category, subject, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'open')`,
          [
            threadId,
            s.schoolId,
            b.studentId ?? null,
            s.userId,
            b.targetType,
            b.targetUserId ?? null,
            b.aboutTeacherId ?? null,
            b.category,
            b.subject,
          ],
        );
        await c.query(
          `INSERT INTO thread_messages (id, school_id, thread_id, sender_user_id, body) VALUES ($1, $2, $3, $4, $5)`,
          [uuidv7(), s.schoolId, threadId, s.userId, b.body],
        );
      },
    );
    res.status(201).json({ id: threadId, status: "open" });
  }),
);

apiRouter.patch(
  "/threads/:id/status",
  requireAuth(["school_owner", "principal", "office_admin", "teacher"]),
  validateBody(updateThreadStatusSchema),
  wrap(async (req, res) => {
    const s = req.session!;
    const threadId = String(req.params.id);
    const { status, assigneeUserId } = req.body as z.infer<
      typeof updateThreadStatusSchema
    >;
    const updated = await withTenantTx(
      { schoolId: s.schoolId!, userId: s.userId },
      async (c) => {
        const r = await c.query(
          `UPDATE threads SET status = $2, assigned_to_user_id = COALESCE($3::uuid, assigned_to_user_id), updated_at = now()
         WHERE id = $1 RETURNING id, status, assigned_to_user_id`,
          [threadId, status, assigneeUserId ?? null],
        );
        return r.rows[0] ?? null;
      },
    );
    if (!updated) throw new HttpError(404, "NOT_FOUND", "Thread not found");
    res.json(updated);
  }),
);

// ============================================================================
// PLATFORM ADMIN (restricted platform_admin DB role — zero student PII)
// ============================================================================
apiRouter.get(
  "/admin/schools",
  requireAuth(["super_admin"]),
  wrap(async (_req, res) => {
    const rows = await withAdminTx(async (c) => {
      const r = await c.query(
        `SELECT school_id, school_code, school_name, status, storage_bytes,
                active_student_count, active_member_count, active_users_30d, created_at
         FROM v_platform_school_stats ORDER BY created_at DESC LIMIT 200`,
      );
      return r.rows;
    });
    res.json(rows);
  }),
);

apiRouter.post(
  "/admin/schools/:id/suspend",
  requireAuth(["super_admin"]),
  validateBody(
    z.object({ reason: z.string().trim().min(3).max(400) }).strict(),
  ),
  wrap(async (req, res) => {
    const schoolId = String(req.params.id);
    const { reason } = req.body as { reason: string };
    const updated = await withAdminTx(async (c) => {
      const r = await c.query(
        `UPDATE schools SET status = 'suspended', suspended_reason = $2, updated_at = now()
         WHERE id = $1 RETURNING id, code, status`,
        [schoolId, reason],
      );
      await c.query(
        `INSERT INTO platform_audit_logs (id, actor_user_id, event_type, target_school_id, metadata)
         VALUES ($1, $2, 'school.suspended', $3, $4::jsonb)`,
        [uuidv7(), req.session!.userId, schoolId, JSON.stringify({ reason })],
      );
      return r.rows[0] ?? null;
    });
    if (!updated) throw new HttpError(404, "NOT_FOUND", "School not found");
    sessionStore.revokeSchool(schoolId);
    res.json(updated);
  }),
);
