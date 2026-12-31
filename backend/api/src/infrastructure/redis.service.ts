import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { Redis } from "ioredis";
import type { AppEnv } from "../config/env.js";
import type { AuthSession } from "../common/types.js";

const SESSION_PREFIX = "scl:sess:";
const USER_SESSIONS_PREFIX = "scl:usess:";
const SCHOOL_SESSIONS_PREFIX = "scl:ssess:";
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

@Injectable()
export class RedisService implements OnModuleDestroy {
  readonly client: Redis;
  readonly subscriber: Redis;

  constructor(env: AppEnv) {
    this.client = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
    });
    this.subscriber = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
    });
  }

  async saveSession(session: AuthSession): Promise<void> {
    const key = `${SESSION_PREFIX}${session.sessionId}`;
    const pipeline = this.client.pipeline();
    pipeline.set(key, JSON.stringify(session), "EX", SESSION_TTL_SEC);
    pipeline.sadd(
      `${USER_SESSIONS_PREFIX}${session.userId}`,
      session.sessionId,
    );
    pipeline.expire(
      `${USER_SESSIONS_PREFIX}${session.userId}`,
      SESSION_TTL_SEC,
    );
    if (session.schoolId) {
      pipeline.sadd(
        `${SCHOOL_SESSIONS_PREFIX}${session.schoolId}`,
        session.sessionId,
      );
      pipeline.expire(
        `${SCHOOL_SESSIONS_PREFIX}${session.schoolId}`,
        SESSION_TTL_SEC,
      );
    }
    await pipeline.exec();
  }

  async getSession(sessionId: string): Promise<AuthSession | null> {
    const raw = await this.client.get(`${SESSION_PREFIX}${sessionId}`);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  }

  async deleteSession(sessionId: string): Promise<void> {
    const existing = await this.getSession(sessionId);
    const pipeline = this.client.pipeline();
    pipeline.del(`${SESSION_PREFIX}${sessionId}`);
    if (existing) {
      pipeline.srem(`${USER_SESSIONS_PREFIX}${existing.userId}`, sessionId);
      if (existing.schoolId) {
        pipeline.srem(
          `${SCHOOL_SESSIONS_PREFIX}${existing.schoolId}`,
          sessionId,
        );
      }
    }
    await pipeline.exec();
  }

  async revokeAllUserSessions(userId: string): Promise<void> {
    const setKey = `${USER_SESSIONS_PREFIX}${userId}`;
    const ids = await this.client.smembers(setKey);
    if (ids.length === 0) return;
    const pipeline = this.client.pipeline();
    for (const id of ids) pipeline.del(`${SESSION_PREFIX}${id}`);
    pipeline.del(setKey);
    await pipeline.exec();
  }

  async revokeAllSchoolSessions(schoolId: string): Promise<void> {
    const setKey = `${SCHOOL_SESSIONS_PREFIX}${schoolId}`;
    const ids = await this.client.smembers(setKey);
    if (ids.length === 0) return;
    const pipeline = this.client.pipeline();
    for (const id of ids) pipeline.del(`${SESSION_PREFIX}${id}`);
    pipeline.del(setKey);
    await pipeline.exec();
  }

  async publishEvent(
    schoolId: string,
    userId: string,
    event: { kind: string; id: string },
  ): Promise<void> {
    await this.client.publish(
      `scl:events:${schoolId}:${userId}`,
      JSON.stringify({ ...event, at: new Date().toISOString() }),
    );
  }

  async checkRateLimit(
    bucketKey: string,
    limit: number,
    windowSeconds: number,
  ): Promise<boolean> {
    const count = await this.client.incr(`scl:rl:${bucketKey}`);
    if (count === 1) {
      await this.client.expire(`scl:rl:${bucketKey}`, windowSeconds);
    }
    return count <= limit;
  }

  async ping(): Promise<boolean> {
    const res = await this.client.ping();
    return res === "PONG";
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all([
      this.client.quit().catch(() => undefined),
      this.subscriber.quit().catch(() => undefined),
    ]);
  }
}
