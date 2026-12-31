import { Body, Controller, Get, Post, Req } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { SCHOOL_ROLES } from "@scl/shared";
import { RequireRoles } from "../../common/auth.decorators.js";
import type { AuthenticatedRequest } from "../../common/session.middleware.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import { AcademicsService } from "./academics.service.js";
import {
  createClassSchema,
  createSectionSchema,
  createStudentSchema,
  createSubjectSchema,
  createYearSchema,
  promoteStudentsSchema,
} from "./dto/academics.dto.js";

@ApiTags("academics")
@Controller()
export class AcademicsController {
  constructor(private readonly academics: AcademicsService) {}

  @RequireRoles(...SCHOOL_ROLES)
  @Get("school/years")
  listYears(@Req() req: AuthenticatedRequest) {
    return this.academics.listYears(
      req.session!.schoolId!,
      req.session!.userId,
    );
  }

  @RequireRoles("school_owner", "principal")
  @Post("school/years")
  createYear(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(createYearSchema))
    body: {
      label: string;
      startsOn: string;
      endsOn: string;
      isCurrent: boolean;
    },
  ) {
    return this.academics.createYear(
      req.session!.schoolId!,
      req.session!.userId,
      body,
    );
  }

  @RequireRoles(...SCHOOL_ROLES)
  @Get("school/classes")
  listClasses(@Req() req: AuthenticatedRequest) {
    return this.academics.listClasses(
      req.session!.schoolId!,
      req.session!.userId,
    );
  }

  @RequireRoles("school_owner", "principal", "office_admin")
  @Post("school/classes")
  createClass(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(createClassSchema))
    body: { name: string; sortOrder: number },
  ) {
    return this.academics.createClass(
      req.session!.schoolId!,
      req.session!.userId,
      body.name,
      body.sortOrder,
    );
  }

  @RequireRoles("school_owner", "principal", "office_admin")
  @Post("school/sections")
  createSection(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(createSectionSchema))
    body: { classId: string; name: string },
  ) {
    return this.academics.createSection(
      req.session!.schoolId!,
      req.session!.userId,
      body.classId,
      body.name,
    );
  }

  @RequireRoles(...SCHOOL_ROLES)
  @Get("school/subjects")
  listSubjects(@Req() req: AuthenticatedRequest) {
    return this.academics.listSubjects(
      req.session!.schoolId!,
      req.session!.userId,
    );
  }

  @RequireRoles("school_owner", "principal", "office_admin")
  @Post("school/subjects")
  createSubject(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(createSubjectSchema))
    body: { code: string; nameEn: string; nameTe?: string },
  ) {
    return this.academics.createSubject(
      req.session!.schoolId!,
      req.session!.userId,
      body,
    );
  }

  @RequireRoles("school_owner", "principal", "office_admin", "teacher")
  @Get("students")
  listStudents(@Req() req: AuthenticatedRequest) {
    return this.academics.listStudents(
      req.session!.schoolId!,
      req.session!.userId,
    );
  }

  @RequireRoles("school_owner", "principal", "office_admin")
  @Post("students")
  createStudent(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(createStudentSchema))
    body: {
      admissionNo: string;
      fullName: string;
      academicYearId: string;
      sectionId: string;
      rollNo?: string;
    },
  ) {
    return this.academics.createStudent(
      req.session!.schoolId!,
      req.session!.userId,
      body,
    );
  }

  @RequireRoles("school_owner", "principal")
  @Post("school/promote")
  promote(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(promoteStudentsSchema))
    body: {
      fromAcademicYearId: string;
      toAcademicYearId: string;
      toSectionId: string;
      studentIds: string[];
    },
  ) {
    return this.academics.promote(
      req.session!.schoolId!,
      req.session!.userId,
      body,
      req.requestId,
    );
  }
}
