import { Controller, Get, Param, Req } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { SCHOOL_ROLES } from "@scl/shared";
import { RequireRoles } from "../../common/auth.decorators.js";
import type { AuthenticatedRequest } from "../../common/session.middleware.js";
import { FilesService } from "./files.service.js";

@ApiTags("files")
@Controller("attachments")
export class FilesController {
  constructor(private readonly files: FilesService) {}

  @RequireRoles(...SCHOOL_ROLES)
  @Get(":id/url")
  signedUrl(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.files.getSignedAttachmentUrl(
      req.session!.schoolId!,
      req.session!.userId,
      id,
    );
  }
}
