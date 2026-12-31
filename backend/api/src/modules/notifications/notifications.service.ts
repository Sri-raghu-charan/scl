import { Injectable } from "@nestjs/common";
import { NotificationsRepository } from "./notifications.repository.js";

@Injectable()
export class NotificationsService {
  constructor(private readonly repo: NotificationsRepository) {}

  list(schoolId: string, userId: string) {
    return this.repo.listForUser(schoolId, userId);
  }

  async markRead(schoolId: string, userId: string, id: string) {
    await this.repo.markRead(schoolId, userId, id);
    return { ok: true };
  }
}
