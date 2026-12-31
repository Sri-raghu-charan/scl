import { Body, Controller, Get, Param, Patch, Post, Req } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { SCHOOL_ROLES } from "@scl/shared";
import { RequireRoles } from "../../common/auth.decorators.js";
import type { AuthenticatedRequest } from "../../common/session.middleware.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import { CommunicationService } from "./communication.service.js";
import {
  addMessageSchema,
  createAnnouncementSchema,
  createThreadSchema,
  updateThreadStatusSchema,
} from "./dto/communication.dto.js";

@ApiTags("communication")
@Controller()
export class CommunicationController {
  constructor(private readonly comm: CommunicationService) {}

  @RequireRoles(...SCHOOL_ROLES)
  @Get("threads")
  listThreads(@Req() req: AuthenticatedRequest) {
    const s = req.session!;
    return this.comm.listThreads(s.schoolId!, s.userId, s.role);
  }

  @RequireRoles(...SCHOOL_ROLES)
  @Post("threads")
  createThread(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(createThreadSchema))
    body: {
      studentId?: string;
      category: string;
      targetType: string;
      targetUserId?: string;
      aboutTeacherId?: string;
      subject: string;
      body: string;
    },
  ) {
    const s = req.session!;
    return this.comm.createThread(s.schoolId!, s.userId, body);
  }

  @RequireRoles(...SCHOOL_ROLES)
  @Get("threads/:id")
  detail(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    const s = req.session!;
    return this.comm.getThreadDetail(s.schoolId!, s.userId, s.role, id);
  }

  @RequireRoles(...SCHOOL_ROLES)
  @Post("threads/:id/messages")
  reply(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(addMessageSchema)) body: { body: string },
  ) {
    return this.comm.addMessage(
      req.session!.schoolId!,
      req.session!.userId,
      id,
      body.body,
    );
  }

  @RequireRoles("school_owner", "principal", "office_admin", "teacher")
  @Post("threads/:id/notes")
  note(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(addMessageSchema)) body: { body: string },
  ) {
    return this.comm.addInternalNote(
      req.session!.schoolId!,
      req.session!.userId,
      id,
      body.body,
    );
  }

  @RequireRoles(...SCHOOL_ROLES)
  @Post("threads/:id/seen")
  seen(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.comm.markSeen(req.session!.schoolId!, req.session!.userId, id);
  }

  @RequireRoles("school_owner", "principal", "office_admin", "teacher")
  @Patch("threads/:id/status")
  updateStatus(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(updateThreadStatusSchema))
    body: { status: string; assigneeUserId?: string },
  ) {
    return this.comm.updateStatus(
      req.session!.schoolId!,
      req.session!.userId,
      id,
      body.status,
      body.assigneeUserId,
    );
  }

  @RequireRoles(...SCHOOL_ROLES)
  @Get("announcements")
  listAnnouncements(@Req() req: AuthenticatedRequest) {
    return this.comm.listAnnouncements(
      req.session!.schoolId!,
      req.session!.userId,
    );
  }

  @RequireRoles("school_owner", "principal", "teacher")
  @Post("announcements")
  createAnnouncement(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(createAnnouncementSchema))
    body: { sectionId?: string; title: string; body: string },
  ) {
    return this.comm.createAnnouncement(
      req.session!.schoolId!,
      req.session!.userId,
      body,
    );
  }

  @RequireRoles(...SCHOOL_ROLES)
  @Get("school/contacts")
  contacts(@Req() req: AuthenticatedRequest) {
    return this.comm.listVisibleContacts(
      req.session!.schoolId!,
      req.session!.userId,
    );
  }
}
