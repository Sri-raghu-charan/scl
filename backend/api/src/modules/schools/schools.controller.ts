import { Body, Controller, Get, Put, Req } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { SCHOOL_ROLES } from "@scl/shared";
import { RequireRoles } from "../../common/auth.decorators.js";
import type { AuthenticatedRequest } from "../../common/session.middleware.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import { updateBrandingSchema } from "./dto/branding.dto.js";
import { SchoolsService } from "./schools.service.js";

@ApiTags("schools")
@Controller()
export class SchoolsController {
  constructor(private readonly schools: SchoolsService) {}

  @RequireRoles(...SCHOOL_ROLES)
  @Get("me/home")
  async meHome(@Req() req: AuthenticatedRequest) {
    const s = req.session!;
    return this.schools.getMeHome(s.schoolId!, s.userId, s.role);
  }

  @RequireRoles(...SCHOOL_ROLES)
  @Get("school/current")
  async current(@Req() req: AuthenticatedRequest) {
    const s = req.session!;
    return this.schools.getCurrentSchool(s.schoolId!, s.userId);
  }

  @RequireRoles("school_owner", "principal")
  @Put("school/branding")
  async updateBranding(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(updateBrandingSchema))
    body: { accentColor: string; tagline?: string },
  ) {
    const s = req.session!;
    return this.schools.updateBranding(
      s.schoolId!,
      s.userId,
      body.accentColor,
      body.tagline,
      req.requestId,
    );
  }
}
