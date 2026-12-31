import { Injectable } from "@nestjs/common";
import { uuidv7 } from "@scl/shared";
import { DatabaseService } from "../../infrastructure/database.service.js";

@Injectable()
export class AcademicsRepository {
  constructor(private readonly db: DatabaseService) {}

  async listYears(schoolId: string, userId: string) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query(
        `SELECT id, label, starts_on, ends_on, is_current FROM academic_years ORDER BY starts_on DESC`,
      );
      return r.rows;
    });
  }

  async createYear(
    schoolId: string,
    userId: string,
    input: {
      label: string;
      startsOn: string;
      endsOn: string;
      isCurrent: boolean;
    },
  ) {
    const id = uuidv7();
    await this.db.withTenantTx({ schoolId, userId }, async (c) => {
      if (input.isCurrent) {
        await c.query(
          `UPDATE academic_years SET is_current = false WHERE is_current = true`,
        );
      }
      await c.query(
        `INSERT INTO academic_years (id, school_id, label, starts_on, ends_on, is_current)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          id,
          schoolId,
          input.label,
          input.startsOn,
          input.endsOn,
          input.isCurrent,
        ],
      );
    });
    return { id, ...input };
  }

  async listClassesWithSections(schoolId: string, userId: string) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query(
        `SELECT c.id, c.name, c.sort_order,
                COALESCE(json_agg(json_build_object('id', s.id, 'name', s.name) ORDER BY s.name)
                  FILTER (WHERE s.id IS NOT NULL), '[]'::json) AS sections
         FROM classes c
         LEFT JOIN sections s ON s.school_id = c.school_id AND s.class_id = c.id
         GROUP BY c.id ORDER BY c.sort_order ASC, c.name ASC`,
      );
      return r.rows;
    });
  }

  async createClass(
    schoolId: string,
    userId: string,
    name: string,
    sortOrder: number,
  ) {
    const id = uuidv7();
    await this.db.withTenantTx({ schoolId, userId }, async (c) => {
      await c.query(
        `INSERT INTO classes (id, school_id, name, sort_order) VALUES ($1, $2, $3, $4)`,
        [id, schoolId, name, sortOrder],
      );
    });
    return { id, name, sortOrder };
  }

  async createSection(
    schoolId: string,
    userId: string,
    classId: string,
    name: string,
  ) {
    const id = uuidv7();
    await this.db.withTenantTx({ schoolId, userId }, async (c) => {
      await c.query(
        `INSERT INTO sections (id, school_id, class_id, name) VALUES ($1, $2, $3, $4)`,
        [id, schoolId, classId, name],
      );
    });
    return { id, classId, name };
  }

  async listSubjects(schoolId: string, userId: string) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query(
        `SELECT id, code, name_en, name_te FROM subjects ORDER BY name_en ASC`,
      );
      return r.rows;
    });
  }

  async createSubject(
    schoolId: string,
    userId: string,
    input: { code: string; nameEn: string; nameTe?: string },
  ) {
    const id = uuidv7();
    await this.db.withTenantTx({ schoolId, userId }, async (c) => {
      await c.query(
        `INSERT INTO subjects (id, school_id, code, name_en, name_te) VALUES ($1, $2, $3, $4, $5)`,
        [id, schoolId, input.code, input.nameEn, input.nameTe ?? null],
      );
    });
    return { id, ...input };
  }

  async listStudents(schoolId: string, userId: string, limit = 50) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query(
        `SELECT st.id, st.admission_no, st.full_name, st.status,
                e.academic_year_id, e.section_id, e.roll_no
         FROM students st
         LEFT JOIN enrolments e ON e.school_id = st.school_id AND e.student_id = st.id AND e.status = 'active'
         ORDER BY st.full_name ASC LIMIT $1`,
        [limit],
      );
      return r.rows;
    });
  }

  async createStudentWithEnrolment(
    schoolId: string,
    userId: string,
    input: {
      admissionNo: string;
      fullName: string;
      academicYearId: string;
      sectionId: string;
      rollNo?: string;
    },
  ) {
    const studentId = uuidv7();
    await this.db.withTenantTx({ schoolId, userId }, async (c) => {
      await c.query(
        `INSERT INTO students (id, school_id, admission_no, full_name, status)
         VALUES ($1, $2, $3, $4, 'active')`,
        [studentId, schoolId, input.admissionNo, input.fullName],
      );
      await c.query(
        `INSERT INTO enrolments (id, school_id, student_id, academic_year_id, section_id, roll_no, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'active')`,
        [
          uuidv7(),
          schoolId,
          studentId,
          input.academicYearId,
          input.sectionId,
          input.rollNo ?? null,
        ],
      );
    });
    return { id: studentId, ...input };
  }

  async promoteStudents(
    schoolId: string,
    userId: string,
    input: {
      fromAcademicYearId: string;
      toAcademicYearId: string;
      toSectionId: string;
      studentIds: string[];
    },
  ) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      await c.query(
        `UPDATE enrolments SET status = 'promoted', updated_at = now()
         WHERE academic_year_id = $1 AND student_id = ANY($2::uuid[]) AND status = 'active'`,
        [input.fromAcademicYearId, input.studentIds],
      );
      for (const sid of input.studentIds) {
        await c.query(
          `INSERT INTO enrolments (id, school_id, student_id, academic_year_id, section_id, status)
           VALUES ($1, $2, $3, $4, $5, 'active')
           ON CONFLICT (school_id, student_id, academic_year_id) DO NOTHING`,
          [uuidv7(), schoolId, sid, input.toAcademicYearId, input.toSectionId],
        );
      }
      return { promotedCount: input.studentIds.length };
    });
  }
}
