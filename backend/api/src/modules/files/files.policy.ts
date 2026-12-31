import { Injectable } from "@nestjs/common";
import type { Role } from "@scl/shared";

@Injectable()
export class FilesPolicy {
  canUploadHomeworkAttachment(role: Role): boolean {
    return role === "teacher" || role === "principal";
  }
}
