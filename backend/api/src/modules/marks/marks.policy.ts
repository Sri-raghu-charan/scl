import { Injectable } from "@nestjs/common";
import type { Role } from "@scl/shared";

@Injectable()
export class MarksPolicy {
  canEnterMarks(role: Role): boolean {
    return role === "teacher" || role === "principal";
  }

  canPublish(role: Role): boolean {
    return role === "principal" || role === "school_owner";
  }

  /** No public ranking is ever returned to parents or students. */
  allowsDraftVisibility(role: Role): boolean {
    return (
      role === "teacher" || role === "principal" || role === "school_owner"
    );
  }
}
