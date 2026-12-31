import { Injectable, NotFoundException } from "@nestjs/common";
import { QueueService } from "../../infrastructure/queue.service.js";
import { RedisService } from "../../infrastructure/redis.service.js";
import { PlatformAdminRepository } from "./platform-admin.repository.js";

@Injectable()
export class PlatformAdminService {
  constructor(
    private readonly repo: PlatformAdminRepository,
    private readonly redis: RedisService,
    private readonly queues: QueueService,
  ) {}

  listSchools() {
    return this.repo.listSchoolsStats();
  }

  listRegistrations() {
    return this.repo.listPendingRegistrations();
  }

  async suspendSchool(schoolId: string, actorUserId: string, reason: string) {
    const updated = await this.repo.setSchoolStatus(
      schoolId,
      actorUserId,
      "suspended",
      reason,
    );
    if (!updated)
      throw new NotFoundException({
        title: "School not found",
        code: "NOT_FOUND",
      });
    // Immediately evict all signed-in sessions for the suspended school
    await this.redis.revokeAllSchoolSessions(schoolId);
    return updated;
  }

  async activateSchool(schoolId: string, actorUserId: string) {
    const updated = await this.repo.setSchoolStatus(
      schoolId,
      actorUserId,
      "active",
    );
    if (!updated)
      throw new NotFoundException({
        title: "School not found",
        code: "NOT_FOUND",
      });
    return updated;
  }

  listFeedback() {
    return this.repo.listFeedback();
  }

  async replyFeedback(feedbackId: string, actorUserId: string, reply: string) {
    const updated = await this.repo.replyFeedback(
      feedbackId,
      actorUserId,
      reply,
    );
    if (!updated)
      throw new NotFoundException({
        title: "Feedback not found",
        code: "NOT_FOUND",
      });
    return updated;
  }

  listAudit() {
    return this.repo.listAuditEvents();
  }

  async getSystemHealth() {
    const [redisOk, queueHealth] = await Promise.all([
      this.redis.ping().catch(() => false),
      this.queues.getHealth().catch(() => ({})),
    ]);
    return {
      redisOk,
      queues: queueHealth,
      checkedAt: new Date().toISOString(),
    };
  }
}
