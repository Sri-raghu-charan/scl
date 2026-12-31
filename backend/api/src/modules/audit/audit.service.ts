import { Injectable } from "@nestjs/common";
import { AuditRepository, type AuditEntryInput } from "./audit.repository.js";

@Injectable()
export class AuditService {
  constructor(private readonly repo: AuditRepository) {}

  async record(entry: AuditEntryInput): Promise<void> {
    await this.repo.append(entry);
  }

  async listRecent(schoolId: string, actorUserId: string, limit = 50) {
    return this.repo.listRecent(
      schoolId,
      actorUserId,
      Math.min(Math.max(limit, 1), 100),
    );
  }
}
