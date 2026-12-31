import { SetMetadata } from "@nestjs/common";
import type { Role } from "@scl/shared";

export const ROLES_KEY = "scl:roles";
export const PUBLIC_KEY = "scl:public";
export const ALLOW_PENDING_PASSWORD_KEY = "scl:allow_pending_password";
export const ALLOW_PRE_MFA_KEY = "scl:allow_pre_mfa";
export const ALLOW_NO_CONSENT_KEY = "scl:allow_no_consent";

export const Public = () => SetMetadata(PUBLIC_KEY, true);
export const RequireRoles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
export const AllowPendingPassword = () =>
  SetMetadata(ALLOW_PENDING_PASSWORD_KEY, true);
export const AllowPreMfa = () => SetMetadata(ALLOW_PRE_MFA_KEY, true);
export const AllowNoConsent = () => SetMetadata(ALLOW_NO_CONSENT_KEY, true);
