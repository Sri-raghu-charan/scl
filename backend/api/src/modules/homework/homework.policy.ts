import { Injectable } from "@nestjs/common";
import type { Role } from "@scl/shared";

@Injectable()
export class HomeworkPolicy {
  canCreate(role: Role): boolean {
    return role === "teacher" || role === "principal";
  }

  canRecordView(role: Role): boolean {
    return role === "parent" || role === "student";
  }
}
