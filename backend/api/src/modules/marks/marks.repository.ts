import { ConflictException, Injectable } from "@nestjs/common";
import { uuidv7 } from "@scl/shared";
import { DatabaseService } from "../../infrastructure/database.service.js";

@Injectable()
export class MarksRepository {
  constructor(private readonly db: DatabaseService) {}

  async listExams(schoolId: string, userId: string, includeDrafts: boolean) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query(
        `SELECT id, academic_year_id, name, exam_date, status, published_at
         FROM exams
         WHERE ($1::boolean = true OR status = 'published')
         ORDER BY created_at DESC LIMIT 50`,
        [includeDrafts],
      );
      return r.rows;
    });
  }

  async createExam(
    schoolId: string,
    userId: string,
    input: { academicYearId: string; name: string; examDate?: string },
  ) {
    const id = uuidv7();
    await this.db.withTenantTx({ schoolId, userId }, async (c) => {
      await c.query(
        `INSERT INTO exams (id, school_id, academic_year_id, name, exam_date, status)
         VALUES ($1, $2, $3, $4, $5, 'draft')`,
        [
          id,
          schoolId,
          input.academicYearId,
          input.name,
          input.examDate ?? null,
        ],
      );
    });
    return { id, ...input, status: "draft" as const };
  }

  /**
   * Optimistic-concurrency marks upsert: refuses silent overwrite between two editors.
   * Every modification appends an immutable row to `mark_audit_logs`.
   */
  async upsertDraftMarks(
    schoolId: string,
    actorUserId: string,
    examSubjectId: string,
    entries: Array<{
      studentId: string;
      score: number | null;
      isAbsent: boolean;
      version: number;
    }>,
    reason?: string,
  ) {
    return this.db.withTenantTx(
      { schoolId, userId: actorUserId },
      async (c) => {
        for (const e of entries) {
          const existing = await c.query<{
            id: string;
            score: string | null;
            is_absent: boolean;
            version: number;
          }>(
            `SELECT id, score, is_absent, version FROM marks
           WHERE exam_subject_id = $1 AND student_id = $2 FOR UPDATE`,
            [examSubjectId, e.studentId],
          );

          const prev = existing.rows[0];
          if (!prev) {
            const markId = uuidv7();
            await c.query(
              `INSERT INTO marks (id, school_id, exam_subject_id, student_id, score, is_absent, is_draft, version, entered_by_user_id)
             VALUES ($1, $2, $3, $4, $5, $6, true, 1, $7)`,
              [
                markId,
                schoolId,
                examSubjectId,
                e.studentId,
                e.score,
                e.isAbsent,
                actorUserId,
              ],
            );
            await c.query(
              `INSERT INTO mark_audit_logs (id, school_id, mark_id, actor_user_id, previous_score, previous_is_absent, new_score, new_is_absent, reason)
             VALUES ($1, $2, $3, $4, NULL, NULL, $5, $6, $7)`,
              [
                uuidv7(),
                schoolId,
                markId,
                actorUserId,
                e.score,
                e.isAbsent,
                reason ?? "Initial draft entry",
              ],
            );
          } else {
            if (prev.version !== e.version) {
              throw new ConflictException({
                title: "Marks were modified by another editor",
                code: "MARKS_VERSION_CONFLICT",
                detail: `Reload marks for student ${e.studentId} (expected v${prev.version}, got v${e.version}).`,
              });
            }
            await c.query(
              `UPDATE marks SET score = $2, is_absent = $3, version = version + 1, updated_at = now()
             WHERE id = $1`,
              [prev.id, e.score, e.isAbsent],
            );
            await c.query(
              `INSERT INTO mark_audit_logs (id, school_id, mark_id, actor_user_id, previous_score, previous_is_absent, new_score, new_is_absent, reason)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
              [
                uuidv7(),
                schoolId,
                prev.id,
                actorUserId,
                prev.score,
                prev.is_absent,
                e.score,
                e.isAbsent,
                reason ?? "Updated draft",
              ],
            );
          }
        }
        return { saved: entries.length };
      },
    );
  }

  async publishExam(schoolId: string, actorUserId: string, examId: string) {
    return this.db.withTenantTx(
      { schoolId, userId: actorUserId },
      async (c) => {
        await c.query(
          `UPDATE marks m SET is_draft = false, updated_at = now()
         FROM exam_subjects es
         WHERE es.school_id = m.school_id AND es.id = m.exam_subject_id AND es.exam_id = $1`,
          [examId],
        );
        const r = await c.query(
          `UPDATE exams SET status = 'published', published_at = now(), published_by_user_id = $2, updated_at = now()
         WHERE id = $1 RETURNING id, status, published_at`,
          [examId, actorUserId],
        );
        return r.rows[0] ?? null;
      },
    );
  }

  async getStudentProgress(
    schoolId: string,
    userId: string,
    studentId: string,
  ) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query(
        `SELECT ay.label AS academic_year, e.name AS exam_name, s.name_en AS subject_name,
                es.max_marks, m.score, m.is_absent, e.published_at
         FROM marks m
         JOIN exam_subjects es ON es.school_id = m.school_id AND es.id = m.exam_subject_id
         JOIN exams e ON e.school_id = es.school_id AND e.id = es.exam_id
         JOIN academic_years ay ON ay.school_id = e.school_id AND ay.id = e.academic_year_id
         JOIN subjects s ON s.school_id = es.school_id AND s.id = es.subject_id
         WHERE m.student_id = $1 AND e.status = 'published'
         ORDER BY ay.starts_on DESC, e.exam_date DESC NULLS LAST, s.name_en ASC`,
        [studentId],
      );
      return r.rows;
    });
  }
}
