import { Injectable } from "@nestjs/common";
import { uuidv7 } from "@scl/shared";
import { DatabaseService } from "../../infrastructure/database.service.js";

@Injectable()
export class MembersRepository {
  constructor(private readonly db: DatabaseService) {}

  async listPendingSignups(schoolId: string, actorUserId: string) {
    return this.db.withTenantTx(
      { schoolId, userId: actorUserId },
      async (client) => {
        const res = await client.query<{
          id: string;
          user_id: string;
          designation: string;
          full_name: string;
          admission_no: string | null;
          status: string;
          created_at: Date;
        }>(
          `SELECT id, user_id, designation, full_name, admission_no, status, created_at
         FROM signup_requests WHERE status = 'pending' ORDER BY created_at ASC LIMIT 100`,
        );
        return res.rows;
      },
    );
  }

  async approveSignup(
    schoolId: string,
    actorUserId: string,
    requestId: string,
    studentId?: string,
  ) {
    return this.db.withTenantTx(
      { schoolId, userId: actorUserId },
      async (client) => {
        const reqRes = await client.query<{
          id: string;
          user_id: string;
          designation: string;
          status: string;
        }>(
          `SELECT id, user_id, designation, status FROM signup_requests WHERE id = $1 FOR UPDATE`,
          [requestId],
        );
        const row = reqRes.rows[0];
        if (!row || row.status !== "pending") return null;

        await client.query(
          `UPDATE signup_requests SET status = 'approved', reviewed_by_user_id = $2, reviewed_at = now() WHERE id = $1`,
          [requestId, actorUserId],
        );
        await client.query(`UPDATE users SET status = 'active' WHERE id = $1`, [
          row.user_id,
        ]);
        await client.query(
          `INSERT INTO school_memberships (id, school_id, user_id, role, status)
         VALUES ($1, $2, $3, $4, 'active')
         ON CONFLICT (school_id, user_id, role) DO UPDATE SET status = 'active', updated_at = now()`,
          [uuidv7(), schoolId, row.user_id, row.designation],
        );
        if (row.designation === "parent" && studentId) {
          await client.query(
            `INSERT INTO guardian_links (id, school_id, parent_user_id, student_id, status)
           VALUES ($1, $2, $3, $4, 'active')
           ON CONFLICT (school_id, parent_user_id, student_id) DO UPDATE SET status = 'active'`,
            [uuidv7(), schoolId, row.user_id, studentId],
          );
        }
        return row;
      },
    );
  }

  async rejectSignup(
    schoolId: string,
    actorUserId: string,
    requestId: string,
    reason: string,
  ) {
    return this.db.withTenantTx(
      { schoolId, userId: actorUserId },
      async (client) => {
        const res = await client.query(
          `UPDATE signup_requests
         SET status = 'rejected', reviewed_by_user_id = $2, reviewed_at = now(), rejection_reason = $3
         WHERE id = $1 AND status = 'pending'
         RETURNING id, user_id`,
          [requestId, actorUserId, reason],
        );
        return res.rows[0] ?? null;
      },
    );
  }

  async getActiveConsentVersion() {
    return this.db.withPlatformLookup(async (client) => {
      const res = await client.query(
        `SELECT id, version, title_en, title_te, body_en, body_te, published_at
         FROM consent_versions WHERE is_active = true ORDER BY published_at DESC LIMIT 1`,
      );
      return res.rows[0] ?? null;
    });
  }

  async acceptConsent(
    schoolId: string,
    parentUserId: string,
    studentId: string,
    consentVersionId: string,
    verificationMethod: string,
  ) {
    const id = uuidv7();
    await this.db.withTenantTx(
      { schoolId, userId: parentUserId },
      async (client) => {
        await client.query(
          `INSERT INTO parental_consents (id, school_id, student_id, parent_user_id, consent_version_id, verification_method)
         VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            id,
            schoolId,
            studentId,
            parentUserId,
            consentVersionId,
            verificationMethod,
          ],
        );
      },
    );
    return id;
  }

  async withdrawConsent(
    schoolId: string,
    parentUserId: string,
    consentId: string,
    reason: string,
  ) {
    return this.db.withTenantTx(
      { schoolId, userId: parentUserId },
      async (client) => {
        const res = await client.query(
          `UPDATE parental_consents SET withdrawn_at = now(), withdrawal_reason = $3
         WHERE id = $1 AND parent_user_id = $2 AND withdrawn_at IS NULL
         RETURNING id, student_id`,
          [consentId, parentUserId, reason],
        );
        return res.rows[0] ?? null;
      },
    );
  }

  async createDpdpRequest(
    schoolId: string,
    userId: string,
    input: { studentId?: string; requestType: string; details: string },
  ) {
    const id = uuidv7();
    await this.db.withTenantTx({ schoolId, userId }, async (client) => {
      await client.query(
        `INSERT INTO dpdp_requests (id, school_id, requested_by_user_id, student_id, request_type, details)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          id,
          schoolId,
          userId,
          input.studentId ?? null,
          input.requestType,
          input.details,
        ],
      );
    });
    return id;
  }
}
