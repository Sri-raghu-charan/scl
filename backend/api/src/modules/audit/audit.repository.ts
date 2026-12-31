import { Injectable } from "@nestjs/common";
import { uuidv7 } from "@scl/shared";
import { DatabaseService } from "../../infrastructure/database.service.js";

export interface AuditEntryInput {
  schoolId: string;
  actorUserId: string;
  action: string;
  entityType: string;
  entityId?: string;
  requestId?: string;
  metadata?: Record<string, string | number | boolean | null>;
}

@Injectable()
export class AuditRepository {
  constructor(private readonly db: DatabaseService) {}

  async append(entry: AuditEntryInput): Promise<void> {
    await this.db.withTenantTx(
      { schoolId: entry.schoolId, userId: entry.actorUserId },
      async (client) => {
        await client.query(
          `INSERT INTO audit_logs (id, school_id, actor_user_id, action, entity_type, entity_id, request_id, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)`,
          [
            uuidv7(),
            entry.schoolId,
            entry.actorUserId,
            entry.action,
            entry.entityType,
            entry.entityId ?? null,
            entry.requestId ?? null,
            JSON.stringify(entry.metadata ?? {}),
          ],
        );
      },
    );
  }

  async listRecent(schoolId: string, actorUserId: string, limit: number) {
    return this.db.withTenantTx(
      { schoolId, userId: actorUserId },
      async (client) => {
        const res = await client.query(
          `SELECT id, actor_user_id, action, entity_type, entity_id, request_id, metadata, created_at
         FROM audit_logs ORDER BY created_at DESC LIMIT $1`,
          [limit],
        );
        return res.rows;
      },
    );
  }
}
