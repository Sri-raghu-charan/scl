import { Controller, Get, Query, Req } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { RequireRoles } from "../../common/auth.decorators.js";
import type { AuthenticatedRequest } from "../../common/session.middleware.js";
import { AuditService } from "./audit.service.js";

@ApiTags("audit")
@Controller("audit")
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @RequireRoles("school_owner", "principal")
  @Get()
  async list(@Req() req: AuthenticatedRequest, @Query("limit") limit?: string) {
    const parsed = limit ? Number.parseInt(limit, 10) : 50;
    return this.audit.listRecent(
      req.session!.schoolId!,
      req.session!.userId,
      Number.isFinite(parsed) ? parsed : 50,
    );
  }
}
