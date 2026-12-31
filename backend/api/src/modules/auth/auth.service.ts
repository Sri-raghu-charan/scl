import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import argon2 from "argon2";
import * as OTPAuth from "otpauth";
import { requiresMfa, type Role } from "@scl/shared";
import type { AppEnv } from "../../config/env.js";
import type { AuthSession } from "../../common/types.js";
import { APP_ENV } from "../../infrastructure/infrastructure.module.js";
import { RedisService } from "../../infrastructure/redis.service.js";
import { AuthRepository } from "./auth.repository.js";

@Injectable()
export class AuthService {
  private readonly mfaKey: Buffer;

  constructor(
    private readonly repo: AuthRepository,
    private readonly redis: RedisService,
    @Inject(APP_ENV) private readonly env: AppEnv,
  ) {
    this.mfaKey = createHash("sha256").update(env.MFA_ENCRYPTION_KEY).digest();
  }

  private encryptSecret(plain: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.mfaKey, iv);
    const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${iv.toString("base64url")}.${tag.toString("base64url")}.${enc.toString("base64url")}`;
  }

  private decryptSecret(payload: string): string {
    const [ivB64, tagB64, dataB64] = payload.split(".");
    if (!ivB64 || !tagB64 || !dataB64)
      throw new Error("Invalid encrypted MFA payload");
    const decipher = createDecipheriv(
      "aes-256-gcm",
      this.mfaKey,
      Buffer.from(ivB64, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
    return Buffer.concat([
      decipher.update(Buffer.from(dataB64, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  }

  async hashPassword(password: string): Promise<string> {
    return argon2.hash(password, { type: argon2.argon2id });
  }

  private async enforceRateLimit(key: string, max: number, windowSec: number) {
    const ok = await this.redis.checkRateLimit(key, max, windowSec);
    if (!ok) {
      throw new HttpException(
        {
          title: "Too many attempts",
          code: "RATE_LIMITED",
          detail: "Please wait before trying again.",
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  async registerSchool(input: {
    schoolName: string;
    address: string;
    managerName: string;
    email: string;
    password: string;
  }) {
    const passwordHash = await this.hashPassword(input.password);
    const id = await this.repo.createSchoolRegistration({
      schoolName: input.schoolName,
      address: input.address,
      managerName: input.managerName,
      email: input.email,
      passwordHash,
    });
    return { id, status: "pending" as const };
  }

  async signup(input: {
    schoolId: string;
    designation: string;
    fullName: string;
    email?: string;
    password: string;
    admissionNo?: string;
  }) {
    const passwordHash = await this.hashPassword(input.password);
    const id = await this.repo.createUnifiedSignup({
      schoolId: input.schoolId,
      designation: input.designation,
      fullName: input.fullName,
      email: input.email,
      passwordHash,
      admissionNo: input.admissionNo,
    });
    return { id, status: "pending" as const };
  }

  async listPublicSchools() {
    return this.repo.listPublicSchools();
  }

  async loginWithEmail(
    email: string,
    password: string,
    ip: string,
  ): Promise<AuthSession> {
    await this.enforceRateLimit(`login:acct:${email}`, 10, 900);
    await this.enforceRateLimit(`login:ip:${ip}`, 100, 900);

    const user = await this.repo.findUserByEmail(email);
    if (!user || user.status !== "active") {
      // Constant-time-style error message to prevent user enumeration
      throw new UnauthorizedException({
        title: "Invalid credentials",
        code: "INVALID_CREDENTIALS",
      });
    }

    const valid = await argon2.verify(user.password_hash, password);
    if (!valid) {
      throw new UnauthorizedException({
        title: "Invalid credentials",
        code: "INVALID_CREDENTIALS",
      });
    }

    let role: Role;
    let schoolId: string | null = null;
    if (user.is_super_admin) {
      role = "super_admin";
    } else {
      const memberships = await this.repo.findActiveMemberships(user.id);
      const primary = memberships[0];
      if (!primary) {
        throw new UnauthorizedException({
          title: "Account pending approval",
          code: "PENDING_APPROVAL",
        });
      }
      role = primary.role as Role;
      schoolId = primary.school_id;
    }

    const consentRequired = schoolId
      ? await this.repo.getConsentStatus(schoolId, user.id, role)
      : false;

    const session: AuthSession = {
      sessionId: randomBytes(32).toString("base64url"),
      userId: user.id,
      schoolId,
      role,
      isSuperAdmin: user.is_super_admin,
      mfaVerified: !requiresMfa(role),
      mustChangePassword: user.must_change_password,
      consentRequired,
      csrfToken: randomBytes(24).toString("base64url"),
      locale: user.locale,
      createdAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
    };

    await this.redis.saveSession(session);
    await this.repo.touchLastSeen(user.id);
    return session;
  }

  async loginStudent(
    schoolCode: string,
    admissionNo: string,
    password: string,
    ip: string,
  ): Promise<AuthSession> {
    await this.enforceRateLimit(`slogin:${schoolCode}:${admissionNo}`, 10, 900);
    await this.enforceRateLimit(`login:ip:${ip}`, 100, 900);

    const school = await this.repo.findSchoolByCode(schoolCode);
    if (!school || school.status !== "active") {
      throw new UnauthorizedException({
        title: "Invalid credentials",
        code: "INVALID_CREDENTIALS",
      });
    }
    const cred = await this.repo.findStudentCredential(school.id, admissionNo);
    if (!cred) {
      throw new UnauthorizedException({
        title: "Invalid credentials",
        code: "INVALID_CREDENTIALS",
      });
    }
    const valid = await argon2.verify(cred.password_hash, password);
    if (!valid) {
      throw new UnauthorizedException({
        title: "Invalid credentials",
        code: "INVALID_CREDENTIALS",
      });
    }

    const userId = cred.user_id ?? cred.student_id;
    const consentRequired = await this.repo.getConsentStatus(
      school.id,
      userId,
      "student",
    );
    const session: AuthSession = {
      sessionId: randomBytes(32).toString("base64url"),
      userId,
      schoolId: school.id,
      role: "student",
      isSuperAdmin: false,
      mfaVerified: true,
      mustChangePassword: cred.must_change_password,
      consentRequired,
      csrfToken: randomBytes(24).toString("base64url"),
      locale: "en",
      createdAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
    };

    await this.redis.saveSession(session);
    return session;
  }

  async enrollMfa(session: AuthSession) {
    const secret = new OTPAuth.Secret({ size: 20 });
    const totp = new OTPAuth.TOTP({
      issuer: "School Connect",
      label: session.userId.slice(0, 8),
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret,
    });
    const recoveryCodes = Array.from({ length: 8 }, () =>
      randomBytes(5).toString("hex"),
    );
    const recoveryHashes = await Promise.all(
      recoveryCodes.map((c) => this.hashPassword(c)),
    );
    await this.repo.saveMfaSecret(
      session.userId,
      this.encryptSecret(secret.base32),
      recoveryHashes,
    );
    return { otpauthUri: totp.toString(), recoveryCodes };
  }

  async verifyMfa(session: AuthSession, code: string) {
    const record = await this.repo.getMfaRecord(session.userId);
    if (!record) {
      throw new BadRequestException({
        title: "MFA not enrolled",
        code: "MFA_NOT_ENROLLED",
      });
    }
    const base32 = this.decryptSecret(record.secret_encrypted);
    const totp = new OTPAuth.TOTP({
      issuer: "School Connect",
      label: session.userId.slice(0, 8),
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(base32),
    });
    const delta = totp.validate({ token: code.trim(), window: 1 });
    if (delta === null) {
      throw new UnauthorizedException({
        title: "Invalid verification code",
        code: "MFA_INVALID",
      });
    }
    await this.repo.markMfaVerified(session.userId);
    const updated: AuthSession = {
      ...session,
      mfaVerified: true,
      lastActiveAt: new Date().toISOString(),
    };
    await this.redis.saveSession(updated);
    return updated;
  }

  async logout(sessionId: string): Promise<void> {
    await this.redis.deleteSession(sessionId);
  }

  getCookieOptions() {
    return {
      httpOnly: true,
      secure: this.env.COOKIE_SECURE,
      sameSite: "lax" as const,
      path: "/",
      domain: this.env.COOKIE_DOMAIN || undefined,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    };
  }
}
