import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { describe, expect, it } from "vitest";
import { AccessGuard } from "./access.guard.js";
import {
  ALLOW_NO_CONSENT_KEY,
  ALLOW_PENDING_PASSWORD_KEY,
  ALLOW_PRE_MFA_KEY,
  PUBLIC_KEY,
  ROLES_KEY,
} from "./auth.decorators.js";
import { loadEnv } from "../config/env.js";
import { detectAllowedMime } from "../infrastructure/storage.service.js";
import type { AuthSession, RequestWithSession } from "./types.js";

function makeContext(
  req: RequestWithSession,
  metadata: Record<string, unknown>,
) {
  const reflector = {
    getAllAndOverride: (key: string) => metadata[key],
  } as unknown as Reflector;
  const guard = new AccessGuard(reflector);
  const ctx = {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({ getRequest: () => req }),
  };
  return { guard, ctx: ctx as never };
}

const baseSession: AuthSession = {
  sessionId: "s1",
  userId: "u1",
  schoolId: "sch1",
  role: "teacher",
  isSuperAdmin: false,
  mfaVerified: false,
  mustChangePassword: false,
  consentRequired: false,
  csrfToken: "csrf-valid-token",
  locale: "en",
  createdAt: new Date().toISOString(),
  lastActiveAt: new Date().toISOString(),
};

describe("AccessGuard (default deny)", () => {
  it("allows @Public() routes without a session", () => {
    const { guard, ctx } = makeContext(
      { requestId: "r1", method: "GET", url: "/health/live", headers: {} },
      { [PUBLIC_KEY]: true },
    );
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it("rejects unauthenticated requests to protected routes", () => {
    const { guard, ctx } = makeContext(
      { requestId: "r1", method: "GET", url: "/me/home", headers: {} },
      { [ROLES_KEY]: ["teacher"] },
    );
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });

  it("fails closed when route omits @RequireRoles()", () => {
    const { guard, ctx } = makeContext(
      {
        requestId: "r1",
        method: "GET",
        url: "/unannotated",
        headers: {},
        session: baseSession,
      },
      {},
    );
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it("blocks mutating requests with missing or wrong CSRF token", () => {
    const { guard, ctx } = makeContext(
      {
        requestId: "r1",
        method: "POST",
        url: "/homework",
        headers: { "x-csrf-token": "wrong" },
        session: baseSession,
      },
      { [ROLES_KEY]: ["teacher"] },
    );
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it("enforces MFA for school_owner and super_admin", () => {
    const { guard, ctx } = makeContext(
      {
        requestId: "r1",
        method: "GET",
        url: "/school/setup",
        headers: {},
        session: { ...baseSession, role: "school_owner", mfaVerified: false },
      },
      { [ROLES_KEY]: ["school_owner"] },
    );
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);

    const allowed = makeContext(
      {
        requestId: "r1",
        method: "GET",
        url: "/auth/mfa",
        headers: {},
        session: { ...baseSession, role: "school_owner", mfaVerified: false },
      },
      { [ROLES_KEY]: ["school_owner"], [ALLOW_PRE_MFA_KEY]: true },
    );
    expect(allowed.guard.canActivate(allowed.ctx)).toBe(true);
  });

  it("enforces forced password change and DPDP parental consent", () => {
    const pw = makeContext(
      {
        requestId: "r1",
        method: "GET",
        url: "/me/home",
        headers: {},
        session: { ...baseSession, mustChangePassword: true },
      },
      { [ROLES_KEY]: ["teacher"], [ALLOW_PENDING_PASSWORD_KEY]: false },
    );
    expect(() => pw.guard.canActivate(pw.ctx)).toThrow(ForbiddenException);

    const consent = makeContext(
      {
        requestId: "r1",
        method: "GET",
        url: "/homework",
        headers: {},
        session: { ...baseSession, role: "student", consentRequired: true },
      },
      { [ROLES_KEY]: ["student"], [ALLOW_NO_CONSENT_KEY]: false },
    );
    expect(() => consent.guard.canActivate(consent.ctx)).toThrow(
      ForbiddenException,
    );
  });
});

describe("detectAllowedMime (magic bytes)", () => {
  it("accepts JPEG, PNG, WEBP, and PDF and rejects executables", () => {
    expect(
      detectAllowedMime(
        Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]),
      ),
    ).toBe("image/jpeg");
    expect(
      detectAllowedMime(
        Buffer.from([
          0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
        ]),
      ),
    ).toBe("image/png");
    expect(detectAllowedMime(Buffer.from("RIFF1234WEBP"))).toBe("image/webp");
    expect(detectAllowedMime(Buffer.from("%PDF-1.7\n1 0 obj"))).toBe(
      "application/pdf",
    );
    expect(
      detectAllowedMime(
        Buffer.from("MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00"),
      ),
    ).toBeNull();
  });
});

describe("loadEnv", () => {
  it("fails closed in production when COOKIE_SECURE is false", () => {
    expect(() =>
      loadEnv({
        NODE_ENV: "production",
        DATABASE_URL: "postgresql://a",
        ADMIN_DATABASE_URL: "postgresql://b",
        REDIS_URL: "redis://localhost:6379",
        SESSION_SECRET: "a".repeat(32),
        CSRF_SECRET: "b".repeat(32),
        MFA_ENCRYPTION_KEY: "c".repeat(32),
        COOKIE_SECURE: "false",
      }),
    ).toThrow(/COOKIE_SECURE/);
  });
});
