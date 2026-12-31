import {
  Controller,
  Get,
  Param,
  Post,
  Req,
  Sse,
  type MessageEvent,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Observable } from "rxjs";
import { SCHOOL_ROLES } from "@scl/shared";
import { RequireRoles } from "../../common/auth.decorators.js";
import type { AuthenticatedRequest } from "../../common/session.middleware.js";
import { RedisService } from "../../infrastructure/redis.service.js";
import { NotificationsService } from "./notifications.service.js";

@ApiTags("notifications")
@Controller()
export class NotificationsController {
  constructor(
    private readonly notifications: NotificationsService,
    private readonly redis: RedisService,
  ) {}

  @RequireRoles(...SCHOOL_ROLES)
  @Get("notifications")
  list(@Req() req: AuthenticatedRequest) {
    return this.notifications.list(req.session!.schoolId!, req.session!.userId);
  }

  @RequireRoles(...SCHOOL_ROLES)
  @Post("notifications/:id/read")
  markRead(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.notifications.markRead(
      req.session!.schoolId!,
      req.session!.userId,
      id,
    );
  }

  @RequireRoles(...SCHOOL_ROLES)
  @Sse("events/stream")
  stream(@Req() req: AuthenticatedRequest): Observable<MessageEvent> {
    const channel = `scl:events:${req.session!.schoolId!}:${req.session!.userId}`;
    return new Observable<MessageEvent>((subscriber) => {
      const handler = (ch: string, msg: string) => {
        if (ch === channel) subscriber.next({ data: msg });
      };
      this.redis.subscriber.subscribe(channel).catch(() => undefined);
      this.redis.subscriber.on("message", handler);
      return () => {
        this.redis.subscriber.off("message", handler);
        this.redis.subscriber.unsubscribe(channel).catch(() => undefined);
      };
    });
  }
}
