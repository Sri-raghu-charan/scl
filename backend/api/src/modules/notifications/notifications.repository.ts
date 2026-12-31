import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../infrastructure/database.service.js";

@Injectable()
export class NotificationsRepository {
  constructor(private readonly db: DatabaseService) {}

  async listForUser(schoolId: string, userId: string) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query(
        `SELECT id, kind, title, href, read_at, created_at
         FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
        [userId],
      );
      return r.rows;
    });
  }

  async markRead(schoolId: string, userId: string, notificationId: string) {
    await this.db.withTenantTx({ schoolId, userId }, async (c) => {
      await c.query(
        `UPDATE notifications SET read_at = now() WHERE id = $1 AND user_id = $2`,
        [notificationId, userId],
      );
    });
  }
}
