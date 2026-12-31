import { timingSafeEqual } from "node:crypto";
import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { requiresMfa, type Role } from "@scl/shared";
import {
  ALLOW_NO_CONSENT_KEY,
  ALLOW_PENDING_PASSWORD_KEY,
  ALLOW_PRE_MFA_KEY,
  PUBLIC_KEY,
  ROLES_KEY,
} from "./auth.decorators.js";
import type { RequestWithSession } from "./types.js";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Default-deny authorization guard:
 * - Public routes require explicit @Public()
 * - Authenticated routes require explicit @RequireRoles(...)
 * - Enforces CSRF header on mutating methods
 * - Enforces forced password change, MFA (super_admin & school_owner), and DPDP parental consent
 */
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<RequestWithSession>();
    const session = req.session;
    if (!session) {
      throw new UnauthorizedException({
        title: "Authentication required",
        code: "UNAUTHENTICATED",
      });
    }

    if (MUTATING_METHODS.has(req.method.toUpperCase())) {
      const header = req.headers["x-csrf-token"];
      const provided = Array.isArray(header) ? header[0] : header;
      if (!provided || !safeCompare(provided, session.csrfToken)) {
        throw new ForbiddenException({
          title: "Invalid CSRF token",
          code: "CSRF_INVALID",
        });
      }
    }

    const allowPendingPw = this.reflector.getAllAndOverride<boolean>(
      ALLOW_PENDING_PASSWORD_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (session.mustChangePassword && !allowPendingPw) {
      throw new ForbiddenException({
        title: "Password change required",
        code: "PASSWORD_CHANGE_REQUIRED",
      });
    }

    const allowPreMfa = this.reflector.getAllAndOverride<boolean>(
      ALLOW_PRE_MFA_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (requiresMfa(session.role) && !session.mfaVerified && !allowPreMfa) {
      throw new ForbiddenException({
        title: "MFA verification required",
        code: "MFA_REQUIRED",
      });
    }

    const allowNoConsent = this.reflector.getAllAndOverride<boolean>(
      ALLOW_NO_CONSENT_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (session.consentRequired && !allowNoConsent) {
      throw new ForbiddenException({
        title: "Parental consent required",
        code: "PARENTAL_CONSENT_REQUIRED",
      });
    }

    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    // Fail closed if route forgets to declare @RequireRoles()
    if (!requiredRoles || requiredRoles.length === 0) {
      throw new ForbiddenException({
        title: "Route missing explicit permission declaration",
        code: "FORBIDDEN",
      });
    }

    if (!requiredRoles.includes(session.role)) {
      throw new ForbiddenException({
        title: "Insufficient permission",
        code: "FORBIDDEN",
      });
    }

    return true;
  }
}
