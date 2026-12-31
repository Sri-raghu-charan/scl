import { Body, Controller, Get, Param, Post, Req } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import {
  consentAcceptanceSchema,
  dpdpRequestSchema,
  SCHOOL_ROLES,
} from "@scl/shared";
import { AllowNoConsent, RequireRoles } from "../../common/auth.decorators.js";
import type { AuthenticatedRequest } from "../../common/session.middleware.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import { approveSignupSchema, rejectSignupSchema } from "./dto/members.dto.js";
import { MembersService } from "./members.service.js";

@ApiTags("members")
@Controller()
export class MembersController {
  constructor(private readonly members: MembersService) {}

  @RequireRoles("school_owner", "principal", "office_admin", "teacher")
  @Get("approvals")
  listApprovals(@Req() req: AuthenticatedRequest) {
    const s = req.session!;
    return this.members.listApprovals(s.schoolId!, s.userId, s.role);
  }

  @RequireRoles("school_owner", "principal", "office_admin", "teacher")
  @Post("approvals/:id/approve")
  approve(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(approveSignupSchema))
    body: { studentId?: string },
  ) {
    const s = req.session!;
    return this.members.approve(
      s.schoolId!,
      s.userId,
      s.role,
      id,
      body.studentId,
      req.requestId,
    );
  }

  @RequireRoles("school_owner", "principal", "office_admin", "teacher")
  @Post("approvals/:id/reject")
  reject(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(rejectSignupSchema)) body: { reason: string },
  ) {
    const s = req.session!;
    return this.members.reject(
      s.schoolId!,
      s.userId,
      id,
      body.reason,
      req.requestId,
    );
  }

  @RequireRoles(...SCHOOL_ROLES)
  @AllowNoConsent()
  @Get("consent/current")
  currentConsent() {
    return this.members.getCurrentConsent();
  }

  @RequireRoles("parent", "office_admin", "principal", "school_owner")
  @AllowNoConsent()
  @Post("consent/accept")
  acceptConsent(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(consentAcceptanceSchema))
    body: {
      studentId: string;
      consentVersionId: string;
      verificationMethod: string;
    },
  ) {
    const s = req.session!;
    return this.members.acceptConsent(
      s.schoolId!,
      s.userId,
      body.studentId,
      body.consentVersionId,
      body.verificationMethod,
      req.requestId,
    );
  }

  @RequireRoles("parent")
  @AllowNoConsent()
  @Post("consent/:id/withdraw")
  withdrawConsent(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(rejectSignupSchema)) body: { reason: string },
  ) {
    const s = req.session!;
    return this.members.withdrawConsent(
      s.schoolId!,
      s.userId,
      id,
      body.reason,
      req.requestId,
    );
  }

  @RequireRoles(...SCHOOL_ROLES)
  @AllowNoConsent()
  @Post("dpdp/requests")
  dpdpRequest(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(dpdpRequestSchema))
    body: { studentId?: string; requestType: string; details: string },
  ) {
    const s = req.session!;
    return this.members.submitDpdpRequest(s.schoolId!, s.userId, body);
  }
}
