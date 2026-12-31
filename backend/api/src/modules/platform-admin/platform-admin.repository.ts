import { Injectable } from "@nestjs/common";
import { uuidv7 } from "@scl/shared";
import { DatabaseService } from "../../infrastructure/database.service.js";

/**
 * Uses strictly the `platform_admin` PostgreSQL role.
 * Has zero SELECT privileges on student names, marks, fees, homework, or messages.
 */
@Injectable()
export class PlatformAdminRepository {
  constructor(private readonly db: DatabaseService) {}

  async listSchoolsStats() {
    return this.db.withAdminTx(async (c) => {
      const r = await c.query(
        `SELECT school_id, school_code, school_name, status, storage_bytes,
                active_student_count, active_member_count, active_users_30d, created_at
         FROM v_platform_school_stats ORDER BY created_at DESC LIMIT 200`,
      );
      return r.rows;
    });
  }

  async listPendingRegistrations() {
    return this.db.withAdminTx(async (c) => {
      const r = await c.query(
        `SELECT id, school_name, address, manager_name, status, created_at
         FROM school_registrations WHERE status = 'pending' ORDER BY created_at ASC`,
      );
      return r.rows;
    });
  }

  async setSchoolStatus(
    schoolId: string,
    actorUserId: string,
    status: "active" | "suspended",
    reason?: string,
  ) {
    return this.db.withAdminTx(async (c) => {
      const r = await c.query(
        `UPDATE schools SET status = $2, suspended_reason = $3, updated_at = now()
         WHERE id = $1 RETURNING id, code, status`,
        [schoolId, status, reason ?? null],
      );
      await c.query(
        `INSERT INTO platform_audit_logs (id, actor_user_id, event_type, target_school_id, metadata)
         VALUES ($1, $2, $3, $4, $5::jsonb)`,
        [
          uuidv7(),
          actorUserId,
          `school.${status}`,
          schoolId,
          JSON.stringify({ reason: reason ?? null }),
        ],
      );
      return r.rows[0] ?? null;
    });
  }

  async listFeedback() {
    return this.db.withAdminTx(async (c) => {
      const r = await c.query(
        `SELECT id, school_id, subject, body, status, admin_reply, replied_at, created_at
         FROM app_feedback ORDER BY created_at DESC LIMIT 100`,
      );
      return r.rows;
    });
  }

  async replyFeedback(feedbackId: string, actorUserId: string, reply: string) {
    return this.db.withAdminTx(async (c) => {
      const r = await c.query(
        `UPDATE app_feedback SET admin_reply = $2, status = 'replied', replied_by_user_id = $3, replied_at = now(), updated_at = now()
         WHERE id = $1 RETURNING id, status, replied_at`,
        [feedbackId, reply, actorUserId],
      );
      return r.rows[0] ?? null;
    });
  }

  async listAuditEvents() {
    return this.db.withAdminTx(async (c) => {
      const r = await c.query(
        `SELECT id, actor_user_id, event_type, target_school_id, request_id, metadata, created_at
         FROM platform_audit_logs ORDER BY created_at DESC LIMIT 100`,
      );
      return r.rows;
    });
  }
}
