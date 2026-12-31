import { Injectable } from "@nestjs/common";
import type { Role } from "@scl/shared";

@Injectable()
export class FeesPolicy {
  canRecord(role: Role): boolean {
    return (
      role === "office_admin" || role === "school_owner" || role === "principal"
    );
  }

  canViewSummary(role: Role): boolean {
    return (
      role === "school_owner" || role === "principal" || role === "office_admin"
    );
  }
}
