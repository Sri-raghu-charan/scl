import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  detectAllowedMime,
  encryptMfaSecret,
  decryptMfaSecret,
  safeCompare,
  sessionStore,
} from "./lib/security.js";
import { loadEnv } from "./config/env.js";

describe("PERN server security utilities", () => {
  it("encrypts and decrypts TOTP secrets with AES-256-GCM", () => {
    const key = randomBytes(24).toString("hex");
    const cipher = encryptMfaSecret("JBSWY3DPEHPK3PXP", key);
    expect(cipher).not.toContain("JBSWY3DPEHPK3PXP");
    expect(decryptMfaSecret(cipher, key)).toBe("JBSWY3DPEHPK3PXP");
  });

  it("compares CSRF tokens safely in constant time", () => {
    expect(safeCompare("abc123", "abc123")).toBe(true);
    expect(safeCompare("abc123", "abc124")).toBe(false);
    expect(safeCompare("short", "longer-token")).toBe(false);
  });

  it("revokes all sessions belonging to a suspended school immediately", () => {
    sessionStore.save({
      sessionId: "s-a",
      userId: "u-a",
      schoolId: "sch-1",
      role: "teacher",
      isSuperAdmin: false,
      mfaVerified: true,
      mustChangePassword: false,
      consentRequired: false,
      csrfToken: "c1",
      locale: "en",
      createdAt: new Date().toISOString(),
    });
    expect(sessionStore.revokeSchool("sch-1")).toBe(1);
    expect(sessionStore.get("s-a")).toBeNull();
  });

  it("validates allowed upload magic bytes and rejects executables", () => {
    expect(detectAllowedMime(Buffer.from("%PDF-1.7 test data"))).toBe(
      "application/pdf",
    );
    expect(
      detectAllowedMime(
        Buffer.from("MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00"),
      ),
    ).toBeNull();
  });

  it("fails closed in production when COOKIE_SECURE is false", () => {
    expect(() =>
      loadEnv({ NODE_ENV: "production", COOKIE_SECURE: "false" }),
    ).toThrow(/COOKIE_SECURE/);
  });
});
