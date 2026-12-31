import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Public } from "./auth.decorators.js";
import { DatabaseService } from "../infrastructure/database.service.js";
import { RedisService } from "../infrastructure/redis.service.js";

@ApiTags("health")
@Controller("health")
export class HealthController {
  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
  ) {}

  @Public()
  @Get("live")
  live(): { status: "ok" } {
    return { status: "ok" };
  }

  @Public()
  @Get("ready")
  async ready(): Promise<{ status: "ok"; db: boolean; redis: boolean }> {
    let dbOk: boolean;
    let redisOk: boolean;
    try {
      dbOk = await this.db.ping();
    } catch {
      dbOk = false;
    }
    try {
      redisOk = await this.redis.ping();
    } catch {
      redisOk = false;
    }
    if (!dbOk || !redisOk) {
      throw new ServiceUnavailableException({
        title: "Service unavailable",
        code: "NOT_READY",
        detail: `db=${dbOk}, redis=${redisOk}`,
      });
    }
    return { status: "ok", db: dbOk, redis: redisOk };
  }
}
