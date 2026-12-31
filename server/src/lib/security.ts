import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import type { Role } from "@scl/shared";

export interface SessionData {
  sessionId: string;
  userId: string;
  schoolId: string | null;
  role: Role;
  isSuperAdmin: boolean;
  mfaVerified: boolean;
  mustChangePassword: boolean;
  consentRequired: boolean;
  csrfToken: string;
  locale: "en" | "te";
  createdAt: string;
}

/**
 * In-memory session store for single-node dev/tests.
 * Note: For multi-replica production deployments, swap this store adapter with Redis.
 */
const sessions = new Map<string, SessionData>();

export const sessionStore = {
  save(data: SessionData): void {
    sessions.set(data.sessionId, data);
  },
  get(sessionId: string): SessionData | null {
    return sessions.get(sessionId) ?? null;
  },
  delete(sessionId: string): void {
    sessions.delete(sessionId);
  },
  revokeSchool(schoolId: string): number {
    let removed = 0;
    for (const [id, data] of sessions.entries()) {
      if (data.schoolId === schoolId) {
        sessions.delete(id);
        removed++;
      }
    }
    return removed;
  },
};

export function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function encryptMfaSecret(plain: string, secretKey: string): string {
  const key = createHash("sha256").update(secretKey).digest();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${enc.toString("base64url")}`;
}

export function decryptMfaSecret(payload: string, secretKey: string): string {
  const [ivB64, tagB64, dataB64] = payload.split(".");
  if (!ivB64 || !tagB64 || !dataB64)
    throw new Error("Invalid MFA secret payload");
  const key = createHash("sha256").update(secretKey).digest();
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivB64, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

export type AllowedMime =
  "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

export function detectAllowedMime(buffer: Buffer): AllowedMime | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff)
    return "image/jpeg";
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  )
    return "image/png";
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-")
    return "application/pdf";
  return null;
}
