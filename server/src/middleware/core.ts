import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { requiresMfa, type ProblemDetails, type Role } from "@scl/shared";
import {
  safeCompare,
  sessionStore,
  type SessionData,
} from "../lib/security.js";

export const SESSION_COOKIE_NAME = "scl_session";

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      session?: SessionData;
    }
  }
}

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    public readonly title: string,
    public readonly detail?: string,
    public readonly errors?: Array<{ field: string; message: string }>,
  ) {
    super(detail ?? title);
  }
}

export function requestContext(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const incoming = req.headers["x-request-id"];
  req.requestId =
    typeof incoming === "string" && incoming.length <= 128
      ? incoming
      : randomUUID();
  res.setHeader("X-Request-Id", req.requestId);

  const sessionId = (
    req.cookies as Record<string, string | undefined> | undefined
  )?.[SESSION_COOKIE_NAME];
  if (sessionId) {
    const sess = sessionStore.get(sessionId);
    if (sess) req.session = sess;
  }
  next();
}

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function requireAuth(
  roles: ReadonlyArray<Role>,
  options: {
    allowPreMfa?: boolean;
    allowPendingPassword?: boolean;
    allowNoConsent?: boolean;
  } = {},
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const session = req.session;
    if (!session) {
      return next(
        new HttpError(401, "UNAUTHENTICATED", "Authentication required"),
      );
    }
    if (MUTATING.has(req.method.toUpperCase())) {
      const provided = req.headers["x-csrf-token"];
      const token = Array.isArray(provided) ? provided[0] : provided;
      if (!token || !safeCompare(token, session.csrfToken)) {
        return next(new HttpError(403, "CSRF_INVALID", "Invalid CSRF token"));
      }
    }
    if (session.mustChangePassword && !options.allowPendingPassword) {
      return next(
        new HttpError(
          403,
          "PASSWORD_CHANGE_REQUIRED",
          "Password change required",
        ),
      );
    }
    if (
      requiresMfa(session.role) &&
      !session.mfaVerified &&
      !options.allowPreMfa
    ) {
      return next(
        new HttpError(403, "MFA_REQUIRED", "MFA verification required"),
      );
    }
    if (session.consentRequired && !options.allowNoConsent) {
      return next(
        new HttpError(
          403,
          "PARENTAL_CONSENT_REQUIRED",
          "Parental consent required",
        ),
      );
    }
    if (roles.length === 0 || !roles.includes(session.role)) {
      return next(new HttpError(403, "FORBIDDEN", "Insufficient permission"));
    }
    next();
  };
}

export function validateBody<T>(schema: ZodType<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(
        new HttpError(
          400,
          "VALIDATION_ERROR",
          "Validation failed",
          "One or more fields are invalid or unrecognized.",
          parsed.error.issues.map((i) => ({
            field: i.path.join(".") || "body",
            message: i.message,
          })),
        ),
      );
    }
    req.body = parsed.data;
    next();
  };
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  let status = 500;
  let title = "Internal Server Error";
  let detail: string | undefined;
  let code: string | undefined;
  let errors: Array<{ field: string; message: string }> | undefined;

  if (err instanceof HttpError) {
    status = err.status;
    title = err.title;
    detail = err.detail;
    code = err.code;
    errors = err.errors;
  } else if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "23505"
  ) {
    status = 409;
    title = "Conflict";
    detail = "A record with this unique value already exists.";
    code = "UNIQUE_CONFLICT";
  }

  const problem: ProblemDetails = {
    type: `https://schoolconnect.local/problems/${status}`,
    title,
    status,
    detail,
    instance: req.url,
    requestId: req.requestId ?? "unknown",
    code,
    errors,
  };
  res.status(status).type("application/problem+json").json(problem);
}
