import { randomBytes } from "node:crypto";
import argon2 from "argon2";
import {
  Router,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import * as OTPAuth from "otpauth";
import { z } from "zod";
import {
  ALL_ROLES,
  emailLoginSchema,
  requiresMfa,
  schoolRegistrationSchema,
  studentLoginSchema,
  unifiedSignupSchema,
  uuidv7,
  type Role,
} from "@scl/shared";
import { env } from "../config/env.js";
import { withPlatformLookup, withTenantTx } from "../db/pools.js";
import {
  decryptMfaSecret,
  encryptMfaSecret,
  sessionStore,
  type SessionData,
} from "../lib/security.js";
import {
  HttpError,
  requireAuth,
  SESSION_COOKIE_NAME,
  validateBody,
} from "../middleware/core.js";

export const authRouter = Router();

const mfaVerifySchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/),
  })
  .strict();

const wrap =
  (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };

function cookieOpts() {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

authRouter.get(
  "/public/schools",
  wrap(async (_req, res) => {
    const rows = await withPlatformLookup(async (c) => {
      const r = await c.query(
        `SELECT id, code, name FROM schools WHERE status = 'active' ORDER BY name ASC LIMIT 200`,
      );
      return r.rows;
    });
    res.json(rows);
  }),
);

authRouter.post(
  "/onboarding/school-registrations",
  validateBody(schoolRegistrationSchema),
  wrap(async (req, res) => {
    const b = req.body as z.infer<typeof schoolRegistrationSchema>;
    const hash = await argon2.hash(b.password, { type: argon2.argon2id });
    const id = uuidv7();
    await withPlatformLookup(async (c) => {
      await c.query(
        `INSERT INTO school_registrations (id, school_name, address, manager_name, email, password_hash, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending')`,
        [id, b.schoolName, b.address, b.managerName, b.email, hash],
      );
    });
    res.status(201).json({ id, status: "pending" });
  }),
);

authRouter.post(
  "/onboarding/signups",
  validateBody(unifiedSignupSchema),
  wrap(async (req, res) => {
    const b = req.body as z.infer<typeof unifiedSignupSchema>;
    const hash = await argon2.hash(b.password, { type: argon2.argon2id });
    const userId = uuidv7();
    const requestId = uuidv7();
    await withTenantTx({ schoolId: b.schoolId, userId }, async (c) => {
      await c.query(
        `INSERT INTO users (id, email, full_name, status) VALUES ($1, $2, $3, 'pending')`,
        [userId, b.email ?? null, b.fullName],
      );
      await c.query(
        `INSERT INTO password_credentials (user_id, password_hash, must_change_password) VALUES ($1, $2, false)`,
        [userId, hash],
      );
      await c.query(
        `INSERT INTO signup_requests (id, school_id, user_id, designation, full_name, admission_no, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending')`,
        [
          requestId,
          b.schoolId,
          userId,
          b.designation,
          b.fullName,
          b.admissionNo ?? null,
        ],
      );
    });
    res.status(201).json({ id: requestId, status: "pending" });
  }),
);

authRouter.post(
  "/auth/login",
  validateBody(emailLoginSchema),
  wrap(async (req, res) => {
    const { email, password } = req.body as z.infer<typeof emailLoginSchema>;
    const user = await withPlatformLookup(async (c) => {
      const r = await c.query<{
        id: string;
        locale: "en" | "te";
        is_super_admin: boolean;
        status: string;
        password_hash: string;
        must_change_password: boolean;
      }>(
        `SELECT u.id, u.locale, u.is_super_admin, u.status, pc.password_hash, pc.must_change_password
         FROM users u JOIN password_credentials pc ON pc.user_id = u.id WHERE u.email = $1`,
        [email],
      );
      return r.rows[0] ?? null;
    });
    if (
      !user ||
      user.status !== "active" ||
      !(await argon2.verify(user.password_hash, password))
    ) {
      throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid credentials");
    }

    let role: Role;
    let schoolId: string | null = null;
    if (user.is_super_admin) {
      role = "super_admin";
    } else {
      const memberships = await withPlatformLookup(async (c) => {
        const r = await c.query<{ school_id: string; role: Role }>(
          `SELECT sm.school_id, sm.role FROM school_memberships sm
           JOIN schools s ON s.id = sm.school_id
           WHERE sm.user_id = $1 AND sm.status = 'active' AND s.status = 'active'`,
          [user.id],
        );
        return r.rows;
      });
      if (!memberships[0]) {
        throw new HttpError(
          401,
          "PENDING_APPROVAL",
          "Account pending approval",
        );
      }
      role = memberships[0].role;
      schoolId = memberships[0].school_id;
    }

    const session: SessionData = {
      sessionId: randomBytes(32).toString("base64url"),
      userId: user.id,
      schoolId,
      role,
      isSuperAdmin: user.is_super_admin,
      mfaVerified: !requiresMfa(role),
      mustChangePassword: user.must_change_password,
      consentRequired: false,
      csrfToken: randomBytes(24).toString("base64url"),
      locale: user.locale,
      createdAt: new Date().toISOString(),
    };
    sessionStore.save(session);
    res.cookie(SESSION_COOKIE_NAME, session.sessionId, cookieOpts());
    res.json({
      role: session.role,
      schoolId: session.schoolId,
      csrfToken: session.csrfToken,
      mfaRequired: !session.mfaVerified,
      mustChangePassword: session.mustChangePassword,
    });
  }),
);

authRouter.post(
  "/auth/student-login",
  validateBody(studentLoginSchema),
  wrap(async (req, res) => {
    const { schoolCode, admissionNo, password } = req.body as z.infer<
      typeof studentLoginSchema
    >;
    const school = await withPlatformLookup(async (c) => {
      const r = await c.query<{ id: string }>(
        `SELECT id FROM schools WHERE upper(code) = upper($1) AND status = 'active'`,
        [schoolCode],
      );
      return r.rows[0] ?? null;
    });
    if (!school)
      throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid credentials");

    const cred = await withTenantTx(
      { schoolId: school.id, userId: uuidv7() },
      async (c) => {
        const r = await c.query<{
          student_id: string;
          user_id: string | null;
          password_hash: string;
          must_change_password: boolean;
        }>(
          `SELECT slc.student_id, s.user_id, slc.password_hash, slc.must_change_password
         FROM student_login_credentials slc
         JOIN students s ON s.school_id = slc.school_id AND s.id = slc.student_id
         WHERE slc.admission_no = $1 AND s.status = 'active'`,
          [admissionNo],
        );
        return r.rows[0] ?? null;
      },
    );
    if (!cred || !(await argon2.verify(cred.password_hash, password))) {
      throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid credentials");
    }

    const session: SessionData = {
      sessionId: randomBytes(32).toString("base64url"),
      userId: cred.user_id ?? cred.student_id,
      schoolId: school.id,
      role: "student",
      isSuperAdmin: false,
      mfaVerified: true,
      mustChangePassword: cred.must_change_password,
      consentRequired: false,
      csrfToken: randomBytes(24).toString("base64url"),
      locale: "en",
      createdAt: new Date().toISOString(),
    };
    sessionStore.save(session);
    res.cookie(SESSION_COOKIE_NAME, session.sessionId, cookieOpts());
    res.json({
      role: session.role,
      schoolId: session.schoolId,
      csrfToken: session.csrfToken,
      mustChangePassword: session.mustChangePassword,
    });
  }),
);

authRouter.get(
  "/auth/me",
  requireAuth(ALL_ROLES, {
    allowPreMfa: true,
    allowPendingPassword: true,
    allowNoConsent: true,
  }),
  (req, res) => {
    const s = req.session!;
    res.json({
      userId: s.userId,
      schoolId: s.schoolId,
      role: s.role,
      csrfToken: s.csrfToken,
      mfaVerified: s.mfaVerified,
      mustChangePassword: s.mustChangePassword,
      locale: s.locale,
    });
  },
);

authRouter.post(
  "/auth/mfa/enroll",
  requireAuth(["super_admin", "school_owner"], { allowPreMfa: true }),
  wrap(async (req, res) => {
    const s = req.session!;
    const secret = new OTPAuth.Secret({ size: 20 });
    const totp = new OTPAuth.TOTP({
      issuer: "School Connect",
      label: s.userId.slice(0, 8),
      digits: 6,
      period: 30,
      secret,
    });
    const encrypted = encryptMfaSecret(secret.base32, env.MFA_ENCRYPTION_KEY);
    await withPlatformLookup(async (c) => {
      await c.query(
        `INSERT INTO mfa_totp (user_id, secret_encrypted) VALUES ($1, $2)
         ON CONFLICT (user_id) DO UPDATE SET secret_encrypted = EXCLUDED.secret_encrypted, verified_at = NULL`,
        [s.userId, encrypted],
      );
    });
    res.json({ otpauthUri: totp.toString() });
  }),
);

authRouter.post(
  "/auth/mfa/verify",
  requireAuth(["super_admin", "school_owner"], { allowPreMfa: true }),
  validateBody(mfaVerifySchema),
  wrap(async (req, res) => {
    const s = req.session!;
    const { code } = req.body as z.infer<typeof mfaVerifySchema>;
    const row = await withPlatformLookup(async (c) => {
      const r = await c.query<{ secret_encrypted: string }>(
        `SELECT secret_encrypted FROM mfa_totp WHERE user_id = $1`,
        [s.userId],
      );
      return r.rows[0] ?? null;
    });
    if (!row) throw new HttpError(400, "MFA_NOT_ENROLLED", "MFA not enrolled");
    const totp = new OTPAuth.TOTP({
      issuer: "School Connect",
      label: s.userId.slice(0, 8),
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(
        decryptMfaSecret(row.secret_encrypted, env.MFA_ENCRYPTION_KEY),
      ),
    });
    if (totp.validate({ token: code, window: 1 }) === null) {
      throw new HttpError(401, "MFA_INVALID", "Invalid verification code");
    }
    sessionStore.save({ ...s, mfaVerified: true });
    res.json({ mfaVerified: true });
  }),
);

authRouter.post(
  "/auth/logout",
  requireAuth(ALL_ROLES, {
    allowPreMfa: true,
    allowPendingPassword: true,
    allowNoConsent: true,
  }),
  (req, res) => {
    sessionStore.delete(req.session!.sessionId);
    res.clearCookie(SESSION_COOKIE_NAME, { path: "/" });
    res.json({ ok: true });
  },
);
