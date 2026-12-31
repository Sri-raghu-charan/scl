import { Injectable } from "@nestjs/common";
import { requiresMfa, type Role } from "@scl/shared";

@Injectable()
export class AuthPolicy {
  needsMfa(role: Role): boolean {
    return requiresMfa(role);
  }

  canApproveDesignation(actorRole: Role, targetDesignation: string): boolean {
    if (actorRole === "school_owner") {
      return [
        "principal",
        "office_admin",
        "teacher",
        "parent",
        "student",
      ].includes(targetDesignation);
    }
    if (actorRole === "principal") {
      return ["office_admin", "teacher", "parent", "student"].includes(
        targetDesignation,
      );
    }
    if (actorRole === "office_admin" || actorRole === "teacher") {
      return targetDesignation === "parent" || targetDesignation === "student";
    }
    return false;
  }
}
