import { Body, Controller, Get, Param, Post, Req } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { RequireRoles } from "../../common/auth.decorators.js";
import type { AuthenticatedRequest } from "../../common/session.middleware.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import {
  replyFeedbackSchema,
  suspendSchoolSchema,
} from "./dto/platform-admin.dto.js";
import { PlatformAdminService } from "./platform-admin.service.js";

@ApiTags("platform-admin")
@Controller("admin")
export class PlatformAdminController {
  constructor(private readonly admin: PlatformAdminService) {}

  @RequireRoles("super_admin")
  @Get("schools")
  schools() {
    return this.admin.listSchools();
  }

  @RequireRoles("super_admin")
  @Get("registrations")
  registrations() {
    return this.admin.listRegistrations();
  }

  @RequireRoles("super_admin")
  @Post("schools/:id/suspend")
  suspend(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(suspendSchoolSchema)) body: { reason: string },
  ) {
    return this.admin.suspendSchool(id, req.session!.userId, body.reason);
  }

  @RequireRoles("super_admin")
  @Post("schools/:id/activate")
  activate(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.admin.activateSchool(id, req.session!.userId);
  }

  @RequireRoles("super_admin")
  @Get("feedback")
  feedback() {
    return this.admin.listFeedback();
  }

  @RequireRoles("super_admin")
  @Post("feedback/:id/reply")
  replyFeedback(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(replyFeedbackSchema)) body: { reply: string },
  ) {
    return this.admin.replyFeedback(id, req.session!.userId, body.reply);
  }

  @RequireRoles("super_admin")
  @Get("audit")
  audit() {
    return this.admin.listAudit();
  }

  @RequireRoles("super_admin")
  @Get("health")
  health() {
    return this.admin.getSystemHealth();
  }
}
