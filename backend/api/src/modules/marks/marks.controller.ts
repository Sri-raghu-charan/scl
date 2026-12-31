import { Body, Controller, Get, Param, Post, Put, Req } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { SCHOOL_ROLES } from "@scl/shared";
import { RequireRoles } from "../../common/auth.decorators.js";
import type { AuthenticatedRequest } from "../../common/session.middleware.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import { createExamSchema, saveMarksDraftSchema } from "./dto/marks.dto.js";
import { MarksService } from "./marks.service.js";

@ApiTags("marks")
@Controller()
export class MarksController {
  constructor(private readonly marks: MarksService) {}

  @RequireRoles(...SCHOOL_ROLES)
  @Get("exams")
  listExams(@Req() req: AuthenticatedRequest) {
    const s = req.session!;
    return this.marks.listExams(s.schoolId!, s.userId, s.role);
  }

  @RequireRoles("principal", "school_owner")
  @Post("exams")
  createExam(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(createExamSchema))
    body: { academicYearId: string; name: string; examDate?: string },
  ) {
    return this.marks.createExam(
      req.session!.schoolId!,
      req.session!.userId,
      body,
    );
  }

  @RequireRoles("teacher", "principal")
  @Put("exams/marks/draft")
  saveDraft(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(saveMarksDraftSchema))
    body: {
      examSubjectId: string;
      entries: Array<{
        studentId: string;
        score: number | null;
        isAbsent: boolean;
        version: number;
      }>;
      reason?: string;
    },
  ) {
    return this.marks.saveDraft(
      req.session!.schoolId!,
      req.session!.userId,
      body.examSubjectId,
      body.entries,
      body.reason,
    );
  }

  @RequireRoles("principal", "school_owner")
  @Post("exams/:id/publish")
  publish(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.marks.publish(req.session!.schoolId!, req.session!.userId, id);
  }

  @RequireRoles(...SCHOOL_ROLES)
  @Get("students/:id/progress")
  progress(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.marks.getStudentProgress(
      req.session!.schoolId!,
      req.session!.userId,
      id,
    );
  }
}
