import { Injectable } from "@nestjs/common";
import { uuidv7 } from "@scl/shared";
import { DatabaseService } from "../../infrastructure/database.service.js";

@Injectable()
export class CommunicationRepository {
  constructor(private readonly db: DatabaseService) {}

  /**
   * Lists threads visible to the actor:
   * - Complaints about a teacher sent to management are strictly excluded for that teacher.
   */
  async listThreads(schoolId: string, userId: string, role: string) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query(
        `SELECT id, student_id, created_by_user_id, target_type, assigned_to_user_id,
                category, subject, status, last_message_at, created_at
         FROM threads
         WHERE (about_teacher_user_id IS NULL OR about_teacher_user_id <> $1)
           AND (
             $2 IN ('school_owner', 'principal', 'office_admin')
             OR created_by_user_id = $1
             OR target_user_id = $1
             OR assigned_to_user_id = $1
           )
         ORDER BY last_message_at DESC LIMIT 50`,
        [userId, role],
      );
      return r.rows;
    });
  }

  async createThread(
    schoolId: string,
    userId: string,
    input: {
      studentId?: string;
      category: string;
      targetType: string;
      targetUserId?: string;
      aboutTeacherId?: string;
      subject: string;
      body: string;
    },
  ) {
    const threadId = uuidv7();
    await this.db.withTenantTx({ schoolId, userId }, async (c) => {
      await c.query(
        `INSERT INTO threads (id, school_id, student_id, created_by_user_id, target_type, target_user_id, about_teacher_user_id, category, subject, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'open')`,
        [
          threadId,
          schoolId,
          input.studentId ?? null,
          userId,
          input.targetType,
          input.targetUserId ?? null,
          input.aboutTeacherId ?? null,
          input.category,
          input.subject,
        ],
      );
      await c.query(
        `INSERT INTO thread_messages (id, school_id, thread_id, sender_user_id, body)
         VALUES ($1, $2, $3, $4, $5)`,
        [uuidv7(), schoolId, threadId, userId, input.body],
      );
    });
    return { id: threadId, status: "open" as const };
  }

  async getThreadDetail(
    schoolId: string,
    userId: string,
    role: string,
    threadId: string,
    includeInternalNotes: boolean,
  ) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const th = await c.query(
        `SELECT id, student_id, created_by_user_id, target_type, assigned_to_user_id,
                category, subject, status, last_message_at
         FROM threads
         WHERE id = $1
           AND (about_teacher_user_id IS NULL OR about_teacher_user_id <> $2)
           AND (
             $3 IN ('school_owner', 'principal', 'office_admin')
             OR created_by_user_id = $2
             OR target_user_id = $2
             OR assigned_to_user_id = $2
           )`,
        [threadId, userId, role],
      );
      const thread = th.rows[0];
      if (!thread) return null;

      const messages = await c.query(
        `SELECT id, sender_user_id, body, created_at FROM thread_messages
         WHERE thread_id = $1 ORDER BY created_at ASC`,
        [threadId],
      );
      const seen = await c.query(
        `SELECT user_id, seen_at FROM thread_seen_receipts WHERE thread_id = $1`,
        [threadId],
      );
      const notes = includeInternalNotes
        ? (
            await c.query(
              `SELECT id, author_user_id, body, created_at FROM thread_internal_notes
               WHERE thread_id = $1 ORDER BY created_at ASC`,
              [threadId],
            )
          ).rows
        : [];
      return {
        thread,
        messages: messages.rows,
        seenReceipts: seen.rows,
        internalNotes: notes,
      };
    });
  }

  async addMessage(
    schoolId: string,
    userId: string,
    threadId: string,
    body: string,
  ) {
    const id = uuidv7();
    await this.db.withTenantTx({ schoolId, userId }, async (c) => {
      await c.query(
        `INSERT INTO thread_messages (id, school_id, thread_id, sender_user_id, body) VALUES ($1, $2, $3, $4, $5)`,
        [id, schoolId, threadId, userId, body],
      );
      await c.query(
        `UPDATE threads SET last_message_at = now(), updated_at = now() WHERE id = $1`,
        [threadId],
      );
    });
    return { id };
  }

  async addInternalNote(
    schoolId: string,
    userId: string,
    threadId: string,
    body: string,
  ) {
    const id = uuidv7();
    await this.db.withTenantTx({ schoolId, userId }, async (c) => {
      await c.query(
        `INSERT INTO thread_internal_notes (id, school_id, thread_id, author_user_id, body) VALUES ($1, $2, $3, $4, $5)`,
        [id, schoolId, threadId, userId, body],
      );
    });
    return { id };
  }

  async markSeen(schoolId: string, userId: string, threadId: string) {
    await this.db.withTenantTx({ schoolId, userId }, async (c) => {
      await c.query(
        `INSERT INTO thread_seen_receipts (id, school_id, thread_id, user_id)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (school_id, thread_id, user_id) DO UPDATE SET seen_at = now()`,
        [uuidv7(), schoolId, threadId, userId],
      );
    });
  }

  async updateStatus(
    schoolId: string,
    userId: string,
    threadId: string,
    status: string,
    assigneeUserId?: string,
  ) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query(
        `UPDATE threads
         SET status = $2,
             assigned_to_user_id = COALESCE($3::uuid, assigned_to_user_id),
             updated_at = now()
         WHERE id = $1 RETURNING id, status, assigned_to_user_id`,
        [threadId, status, assigneeUserId ?? null],
      );
      return r.rows[0] ?? null;
    });
  }

  async listAnnouncements(schoolId: string, userId: string) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query(
        `SELECT a.id, a.section_id, a.title, a.body, a.created_at,
                (SELECT COUNT(*) FROM announcement_reads ar WHERE ar.school_id = a.school_id AND ar.announcement_id = a.id)::int AS read_count
         FROM announcements a ORDER BY a.created_at DESC LIMIT 50`,
      );
      return r.rows;
    });
  }

  async createAnnouncement(
    schoolId: string,
    userId: string,
    input: { sectionId?: string; title: string; body: string },
  ) {
    const id = uuidv7();
    await this.db.withTenantTx({ schoolId, userId }, async (c) => {
      await c.query(
        `INSERT INTO announcements (id, school_id, section_id, author_user_id, title, body) VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          id,
          schoolId,
          input.sectionId ?? null,
          userId,
          input.title,
          input.body,
        ],
      );
    });
    return { id, ...input };
  }

  async listVisibleContacts(schoolId: string, userId: string) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query(
        `SELECT id, label, phone, calling_hours FROM school_call_contacts WHERE is_visible = true ORDER BY label ASC`,
      );
      return r.rows;
    });
  }
}
