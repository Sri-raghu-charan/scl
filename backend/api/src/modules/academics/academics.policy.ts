import { Injectable } from "@nestjs/common";
import type { Role } from "@scl/shared";

@Injectable()
export class AcademicsPolicy {
  canManageSetup(role: Role): boolean {
    return (
      role === "school_owner" || role === "principal" || role === "office_admin"
    );
  }

  canPromoteYear(role: Role): boolean {
    return role === "school_owner" || role === "principal";
  }
}
