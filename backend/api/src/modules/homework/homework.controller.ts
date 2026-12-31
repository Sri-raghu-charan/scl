import { Body, Controller, Get, Param, Post, Query, Req } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { SCHOOL_ROLES } from "@scl/shared";
import { RequireRoles } from "../../common/auth.decorators.js";
import type { AuthenticatedRequest } from "../../common/session.middleware.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import {
  createHomeworkBodySchema,
  recordHomeworkViewSchema,
} from "./dto/homework.dto.js";
import { HomeworkService } from "./homework.service.js";

@ApiTags("homework")
@Controller("homework")
export class HomeworkController {
  constructor(private readonly homework: HomeworkService) {}

  @RequireRoles(...SCHOOL_ROLES)
  @Get()
  list(
    @Req() req: AuthenticatedRequest,
    @Query("sectionId") sectionId?: string,
  ) {
    return this.homework.list(
      req.session!.schoolId!,
      req.session!.userId,
      sectionId,
    );
  }

  @RequireRoles("teacher", "principal")
  @Post()
  create(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(createHomeworkBodySchema))
    body: {
      academicYearId: string;
      sectionId: string;
      subjectId: string;
      title: string;
      instructions: string;
      dueDate: string;
    },
  ) {
    return this.homework.create(
      req.session!.schoolId!,
      req.session!.userId,
      body,
    );
  }

  @RequireRoles("parent", "student")
  @Post(":id/open")
  recordOpen(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(recordHomeworkViewSchema))
    body: { studentId: string },
  ) {
    const s = req.session!;
    return this.homework.recordView(
      s.schoolId!,
      s.userId,
      s.role as "parent" | "student",
      id,
      body.studentId,
    );
  }

  @RequireRoles("teacher", "principal", "school_owner")
  @Get(":id/views")
  views(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.homework.listViews(
      req.session!.schoolId!,
      req.session!.userId,
      id,
    );
  }
}
