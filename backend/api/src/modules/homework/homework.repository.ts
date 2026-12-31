import { Injectable } from "@nestjs/common";
import { uuidv7 } from "@scl/shared";
import { DatabaseService } from "../../infrastructure/database.service.js";

@Injectable()
export class HomeworkRepository {
  constructor(private readonly db: DatabaseService) {}

  async list(schoolId: string, userId: string, sectionId?: string) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query(
        `SELECT h.id, h.section_id, h.subject_id, s.name_en AS subject_name, h.title,
                h.instructions, h.due_date, h.status, h.created_at,
                (SELECT COUNT(*) FROM homework_attachments a WHERE a.school_id = h.school_id AND a.homework_id = h.id)::int AS attachment_count,
                (SELECT COUNT(*) FROM homework_views v WHERE v.school_id = h.school_id AND v.homework_id = h.id)::int AS view_count
         FROM homework h
         JOIN subjects s ON s.school_id = h.school_id AND s.id = h.subject_id
         WHERE ($1::uuid IS NULL OR h.section_id = $1::uuid)
         ORDER BY h.due_date DESC, h.created_at DESC
         LIMIT 50`,
        [sectionId ?? null],
      );
      return r.rows;
    });
  }

  async create(
    schoolId: string,
    teacherUserId: string,
    input: {
      academicYearId: string;
      sectionId: string;
      subjectId: string;
      title: string;
      instructions: string;
      dueDate: string;
    },
  ) {
    const id = uuidv7();
    await this.db.withTenantTx(
      { schoolId, userId: teacherUserId },
      async (c) => {
        await c.query(
          `INSERT INTO homework (id, school_id, academic_year_id, section_id, subject_id, teacher_user_id, title, instructions, due_date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            id,
            schoolId,
            input.academicYearId,
            input.sectionId,
            input.subjectId,
            teacherUserId,
            input.title,
            input.instructions,
            input.dueDate,
          ],
        );
      },
    );
    return { id, ...input, status: "published" as const };
  }

  async recordView(
    schoolId: string,
    viewerUserId: string,
    viewerRole: "parent" | "student",
    homeworkId: string,
    studentId: string,
  ) {
    await this.db.withTenantTx(
      { schoolId, userId: viewerUserId },
      async (c) => {
        await c.query(
          `INSERT INTO homework_views (id, school_id, homework_id, student_id, viewer_user_id, viewer_role)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (school_id, homework_id, student_id, viewer_user_id)
         DO UPDATE SET last_viewed_at = now()`,
          [uuidv7(), schoolId, homeworkId, studentId, viewerUserId, viewerRole],
        );
      },
    );
  }

  async listViews(schoolId: string, actorUserId: string, homeworkId: string) {
    return this.db.withTenantTx(
      { schoolId, userId: actorUserId },
      async (c) => {
        const r = await c.query(
          `SELECT v.student_id, st.full_name AS student_name, v.viewer_role, u.full_name AS viewer_name,
                v.first_viewed_at, v.last_viewed_at
         FROM homework_views v
         JOIN students st ON st.school_id = v.school_id AND st.id = v.student_id
         JOIN users u ON u.id = v.viewer_user_id
         WHERE v.homework_id = $1
         ORDER BY v.last_viewed_at DESC`,
          [homeworkId],
        );
        return r.rows;
      },
    );
  }
}
