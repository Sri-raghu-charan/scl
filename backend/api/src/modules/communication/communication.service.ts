import { Injectable, NotFoundException } from "@nestjs/common";
import type { Role } from "@scl/shared";
import { RedisService } from "../../infrastructure/redis.service.js";
import { CommunicationPolicy } from "./communication.policy.js";
import { CommunicationRepository } from "./communication.repository.js";

@Injectable()
export class CommunicationService {
  constructor(
    private readonly repo: CommunicationRepository,
    private readonly policy: CommunicationPolicy,
    private readonly redis: RedisService,
  ) {}

  listThreads(schoolId: string, userId: string, role: Role) {
    return this.repo.listThreads(schoolId, userId, role);
  }

  createThread(
    schoolId: string,
    userId: string,
    input: {
      studentId?: string;
      category: string;
      targetType: string;
      targetUserId?: string;
      aboutTeacherId?: string;
      subject: string;
      body: string;
    },
  ) {
    return this.repo.createThread(schoolId, userId, input);
  }

  async getThreadDetail(
    schoolId: string,
    userId: string,
    role: Role,
    threadId: string,
  ) {
    const detail = await this.repo.getThreadDetail(
      schoolId,
      userId,
      role,
      threadId,
      this.policy.canViewInternalNotes(role),
    );
    if (!detail)
      throw new NotFoundException({
        title: "Thread not found",
        code: "NOT_FOUND",
      });
    return detail;
  }

  async addMessage(
    schoolId: string,
    userId: string,
    threadId: string,
    body: string,
  ) {
    const msg = await this.repo.addMessage(schoolId, userId, threadId, body);
    await this.redis
      .publishEvent(schoolId, userId, { kind: "thread.message", id: threadId })
      .catch(() => undefined);
    return msg;
  }

  addInternalNote(
    schoolId: string,
    userId: string,
    threadId: string,
    body: string,
  ) {
    return this.repo.addInternalNote(schoolId, userId, threadId, body);
  }

  async markSeen(schoolId: string, userId: string, threadId: string) {
    await this.repo.markSeen(schoolId, userId, threadId);
    return { ok: true };
  }

  async updateStatus(
    schoolId: string,
    userId: string,
    threadId: string,
    status: string,
    assigneeUserId?: string,
  ) {
    const updated = await this.repo.updateStatus(
      schoolId,
      userId,
      threadId,
      status,
      assigneeUserId,
    );
    if (!updated)
      throw new NotFoundException({
        title: "Thread not found",
        code: "NOT_FOUND",
      });
    return updated;
  }

  listAnnouncements(schoolId: string, userId: string) {
    return this.repo.listAnnouncements(schoolId, userId);
  }

  createAnnouncement(
    schoolId: string,
    userId: string,
    input: { sectionId?: string; title: string; body: string },
  ) {
    return this.repo.createAnnouncement(schoolId, userId, input);
  }

  listVisibleContacts(schoolId: string, userId: string) {
    return this.repo.listVisibleContacts(schoolId, userId);
  }
}
