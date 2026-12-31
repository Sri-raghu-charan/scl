import { Injectable } from "@nestjs/common";
import { AuditService } from "../audit/audit.service.js";
import { AcademicsRepository } from "./academics.repository.js";

@Injectable()
export class AcademicsService {
  constructor(
    private readonly repo: AcademicsRepository,
    private readonly audit: AuditService,
  ) {}

  listYears(schoolId: string, userId: string) {
    return this.repo.listYears(schoolId, userId);
  }
  createYear(
    schoolId: string,
    userId: string,
    input: {
      label: string;
      startsOn: string;
      endsOn: string;
      isCurrent: boolean;
    },
  ) {
    return this.repo.createYear(schoolId, userId, input);
  }
  listClasses(schoolId: string, userId: string) {
    return this.repo.listClassesWithSections(schoolId, userId);
  }
  createClass(
    schoolId: string,
    userId: string,
    name: string,
    sortOrder: number,
  ) {
    return this.repo.createClass(schoolId, userId, name, sortOrder);
  }
  createSection(
    schoolId: string,
    userId: string,
    classId: string,
    name: string,
  ) {
    return this.repo.createSection(schoolId, userId, classId, name);
  }
  listSubjects(schoolId: string, userId: string) {
    return this.repo.listSubjects(schoolId, userId);
  }
  createSubject(
    schoolId: string,
    userId: string,
    input: { code: string; nameEn: string; nameTe?: string },
  ) {
    return this.repo.createSubject(schoolId, userId, input);
  }
  listStudents(schoolId: string, userId: string, limit?: number) {
    return this.repo.listStudents(schoolId, userId, limit);
  }
  createStudent(
    schoolId: string,
    userId: string,
    input: {
      admissionNo: string;
      fullName: string;
      academicYearId: string;
      sectionId: string;
      rollNo?: string;
    },
  ) {
    return this.repo.createStudentWithEnrolment(schoolId, userId, input);
  }
  async promote(
    schoolId: string,
    userId: string,
    input: {
      fromAcademicYearId: string;
      toAcademicYearId: string;
      toSectionId: string;
      studentIds: string[];
    },
    requestId?: string,
  ) {
    const result = await this.repo.promoteStudents(schoolId, userId, input);
    await this.audit.record({
      schoolId,
      actorUserId: userId,
      action: "academics.students.promoted",
      entityType: "academic_year",
      entityId: input.toAcademicYearId,
      requestId,
      metadata: { count: result.promotedCount },
    });
    return result;
  }
}
