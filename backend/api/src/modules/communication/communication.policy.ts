import { Injectable } from "@nestjs/common";
import type { Role } from "@scl/shared";

@Injectable()
export class CommunicationPolicy {
  canViewInternalNotes(role: Role): boolean {
    return (
      role === "school_owner" ||
      role === "principal" ||
      role === "office_admin" ||
      role === "teacher"
    );
  }

  canManageThreadStatus(role: Role): boolean {
    return (
      role === "school_owner" ||
      role === "principal" ||
      role === "office_admin" ||
      role === "teacher"
    );
  }

  canPostAnnouncement(role: Role): boolean {
    return (
      role === "school_owner" || role === "principal" || role === "teacher"
    );
  }
}
