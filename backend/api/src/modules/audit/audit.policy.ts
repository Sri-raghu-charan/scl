import { Injectable } from "@nestjs/common";
import type { Role } from "@scl/shared";

@Injectable()
export class AuditPolicy {
  canReadSchoolAudit(role: Role): boolean {
    return role === "school_owner" || role === "principal";
  }
}
