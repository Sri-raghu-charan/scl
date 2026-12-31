import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../infrastructure/database.service.js";

@Injectable()
export class SchoolsRepository {
  constructor(private readonly db: DatabaseService) {}

  async getSchoolWithBranding(schoolId: string, userId: string) {
    return this.db.withTenantTx({ schoolId, userId }, async (client) => {
      const res = await client.query<{
        id: string;
        code: string;
        name: string;
        address: string;
        status: string;
        accent_color: string | null;
        logo_object_key: string | null;
        tagline: string | null;
      }>(
        `SELECT s.id, s.code, s.name, s.address, s.status,
                sb.accent_color, sb.logo_object_key, sb.tagline
         FROM schools s
         LEFT JOIN school_branding sb ON sb.school_id = s.id
         WHERE s.id = $1`,
        [schoolId],
      );
      return res.rows[0] ?? null;
    });
  }

  async upsertBranding(
    schoolId: string,
    userId: string,
    accentColor: string,
    tagline?: string,
  ) {
    return this.db.withTenantTx({ schoolId, userId }, async (client) => {
      await client.query(
        `INSERT INTO school_branding (school_id, accent_color, tagline)
         VALUES ($1, $2, $3)
         ON CONFLICT (school_id) DO UPDATE
           SET accent_color = EXCLUDED.accent_color,
               tagline = COALESCE(EXCLUDED.tagline, school_branding.tagline),
               updated_at = now()`,
        [schoolId, accentColor, tagline ?? null],
      );
    });
  }

  async getHomeSummary(schoolId: string, userId: string, role: string) {
    return this.db.withTenantTx({ schoolId, userId }, async (client) => {
      const counts = await client.query<{
        students: string;
        pending_approvals: string;
        open_threads: string;
        unread_notifications: string;
        upcoming_homework: string;
      }>(
        `SELECT
           (SELECT COUNT(*) FROM students WHERE status = 'active')::text AS students,
           (SELECT COUNT(*) FROM signup_requests WHERE status = 'pending')::text AS pending_approvals,
           (SELECT COUNT(*) FROM threads WHERE status IN ('open', 'seen', 'assigned', 'in_progress', 'reopened'))::text AS open_threads,
           (SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND read_at IS NULL)::text AS unread_notifications,
           (SELECT COUNT(*) FROM homework WHERE status = 'published' AND due_date >= CURRENT_DATE)::text AS upcoming_homework`,
        [userId],
      );
      return { role, counts: counts.rows[0] };
    });
  }
}
