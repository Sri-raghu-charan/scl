import { createLogger } from "./logger.js";
import type { Role } from "@scl/shared";

export interface AuthSession {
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
  lastActiveAt: string;
}

export interface RequestWithSession {
  requestId: string;
  session?: AuthSession;
  cookies?: Record<string, string | undefined>;
  headers: Record<string, string | string[] | undefined>;
  method: string;
  url: string;
  ip?: string;
}

export { createLogger };
