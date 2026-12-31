import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../infrastructure/database.service.js";

@Injectable()
export class FilesRepository {
  constructor(private readonly db: DatabaseService) {}

  async getHomeworkAttachment(
    schoolId: string,
    userId: string,
    attachmentId: string,
  ) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query<{
        id: string;
        object_key: string;
        original_filename: string;
        mime_type: string;
      }>(
        `SELECT id, object_key, original_filename, mime_type FROM homework_attachments WHERE id = $1`,
        [attachmentId],
      );
      return r.rows[0] ?? null;
    });
  }
}
