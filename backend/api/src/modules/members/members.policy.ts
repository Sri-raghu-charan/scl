import { Injectable } from "@nestjs/common";
import type { Role } from "@scl/shared";

@Injectable()
export class MembersPolicy {
  canListApprovals(role: Role): boolean {
    return (
      role === "school_owner" ||
      role === "principal" ||
      role === "office_admin" ||
      role === "teacher"
    );
  }

  canManageConsent(role: Role): boolean {
    return (
      role === "parent" ||
      role === "office_admin" ||
      role === "principal" ||
      role === "school_owner"
    );
  }
}
