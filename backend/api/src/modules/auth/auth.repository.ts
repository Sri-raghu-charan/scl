import { Injectable } from "@nestjs/common";
import { uuidv7 } from "@scl/shared";
import { DatabaseService } from "../../infrastructure/database.service.js";

@Injectable()
export class AuthRepository {
  constructor(private readonly db: DatabaseService) {}

  async findUserByEmail(email: string) {
    return this.db.withPlatformLookup(async (client) => {
      const res = await client.query<{
        id: string;
        email: string;
        full_name: string;
        locale: "en" | "te";
        is_super_admin: boolean;
        status: string;
        password_hash: string;
        must_change_password: boolean;
      }>(
        `SELECT u.id, u.email, u.full_name, u.locale, u.is_super_admin, u.status,
                pc.password_hash, pc.must_change_password
         FROM users u
         JOIN password_credentials pc ON pc.user_id = u.id
         WHERE u.email = $1`,
        [email],
      );
      return res.rows[0] ?? null;
    });
  }

  async findActiveMemberships(userId: string) {
    return this.db.withPlatformLookup(async (client) => {
      const res = await client.query<{
        school_id: string;
        school_name: string;
        school_status: string;
        role: string;
      }>(
        `SELECT sm.school_id, s.name AS school_name, s.status AS school_status, sm.role
         FROM school_memberships sm
         JOIN schools s ON s.id = sm.school_id
         WHERE sm.user_id = $1 AND sm.status = 'active' AND s.status = 'active'`,
        [userId],
      );
      return res.rows;
    });
  }

  async findSchoolByCode(schoolCode: string) {
    return this.db.withPlatformLookup(async (client) => {
      const res = await client.query<{
        id: string;
        code: string;
        name: string;
        status: string;
      }>(
        `SELECT id, code, name, status FROM schools WHERE upper(code) = upper($1)`,
        [schoolCode],
      );
      return res.rows[0] ?? null;
    });
  }

  async findStudentCredential(schoolId: string, admissionNo: string) {
    return this.db.withTenantTx(
      { schoolId, userId: uuidv7() },
      async (client) => {
        const res = await client.query<{
          student_id: string;
          user_id: string | null;
          full_name: string;
          password_hash: string;
          must_change_password: boolean;
        }>(
          `SELECT slc.student_id, s.user_id, s.full_name, slc.password_hash, slc.must_change_password
         FROM student_login_credentials slc
         JOIN students s ON s.school_id = slc.school_id AND s.id = slc.student_id
         WHERE slc.admission_no = $1 AND s.status = 'active'`,
          [admissionNo],
        );
        return res.rows[0] ?? null;
      },
    );
  }

  async createSchoolRegistration(input: {
    schoolName: string;
    address: string;
    managerName: string;
    email: string;
    passwordHash: string;
  }): Promise<string> {
    const id = uuidv7();
    await this.db.withPlatformLookup(async (client) => {
      await client.query(
        `INSERT INTO school_registrations (id, school_name, address, manager_name, email, password_hash, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending')`,
        [
          id,
          input.schoolName,
          input.address,
          input.managerName,
          input.email,
          input.passwordHash,
        ],
      );
    });
    return id;
  }

  async createUnifiedSignup(input: {
    schoolId: string;
    designation: string;
    fullName: string;
    email?: string;
    passwordHash: string;
    admissionNo?: string;
  }): Promise<string> {
    const userId = uuidv7();
    const requestId = uuidv7();
    await this.db.withTenantTx(
      { schoolId: input.schoolId, userId },
      async (client) => {
        await client.query(
          `INSERT INTO users (id, email, full_name, status)
         VALUES ($1, $2, $3, 'pending')`,
          [userId, input.email ?? null, input.fullName],
        );
        await client.query(
          `INSERT INTO password_credentials (user_id, password_hash, must_change_password)
         VALUES ($1, $2, false)`,
          [userId, input.passwordHash],
        );
        await client.query(
          `INSERT INTO signup_requests (id, school_id, user_id, designation, full_name, admission_no, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending')`,
          [
            requestId,
            input.schoolId,
            userId,
            input.designation,
            input.fullName,
            input.admissionNo ?? null,
          ],
        );
      },
    );
    return requestId;
  }

  async listPublicSchools() {
    return this.db.withPlatformLookup(async (client) => {
      const res = await client.query<{
        id: string;
        code: string;
        name: string;
      }>(
        `SELECT id, code, name FROM schools WHERE status = 'active' ORDER BY name ASC LIMIT 200`,
      );
      return res.rows;
    });
  }

  async getMfaRecord(userId: string) {
    return this.db.withPlatformLookup(async (client) => {
      const res = await client.query<{
        secret_encrypted: string;
        recovery_codes_hash: string[];
        verified_at: Date | null;
      }>(
        `SELECT secret_encrypted, recovery_codes_hash, verified_at FROM mfa_totp WHERE user_id = $1`,
        [userId],
      );
      return res.rows[0] ?? null;
    });
  }

  async saveMfaSecret(
    userId: string,
    secretEncrypted: string,
    recoveryCodesHash: string[],
  ) {
    await this.db.withPlatformLookup(async (client) => {
      await client.query(
        `INSERT INTO mfa_totp (user_id, secret_encrypted, recovery_codes_hash)
         VALUES ($1, $2, $3::jsonb)
         ON CONFLICT (user_id) DO UPDATE SET secret_encrypted = EXCLUDED.secret_encrypted, recovery_codes_hash = EXCLUDED.recovery_codes_hash, verified_at = NULL`,
        [userId, secretEncrypted, JSON.stringify(recoveryCodesHash)],
      );
    });
  }

  async markMfaVerified(userId: string) {
    await this.db.withPlatformLookup(async (client) => {
      await client.query(
        `UPDATE mfa_totp SET verified_at = now() WHERE user_id = $1`,
        [userId],
      );
    });
  }

  async getConsentStatus(
    schoolId: string,
    userId: string,
    role: string,
  ): Promise<boolean> {
    if (role !== "student") return false;
    return this.db.withTenantTx({ schoolId, userId }, async (client) => {
      const res = await client.query<{ ok: boolean }>(
        `SELECT EXISTS (
           SELECT 1
           FROM students s
           JOIN parental_consents pc ON pc.school_id = s.school_id AND pc.student_id = s.id
           WHERE s.user_id = $1 AND pc.withdrawn_at IS NULL
         ) AS ok`,
        [userId],
      );
      return !(res.rows[0]?.ok ?? false);
    });
  }

  async touchLastSeen(userId: string) {
    await this.db.withPlatformLookup(async (client) => {
      await client.query(
        `UPDATE users SET last_seen_at = now() WHERE id = $1`,
        [userId],
      );
    });
  }
}
