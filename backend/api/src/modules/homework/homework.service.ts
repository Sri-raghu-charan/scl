import { Injectable } from "@nestjs/common";
import { HomeworkRepository } from "./homework.repository.js";

@Injectable()
export class HomeworkService {
  constructor(private readonly repo: HomeworkRepository) {}

  list(schoolId: string, userId: string, sectionId?: string) {
    return this.repo.list(schoolId, userId, sectionId);
  }

  create(
    schoolId: string,
    teacherUserId: string,
    input: {
      academicYearId: string;
      sectionId: string;
      subjectId: string;
      title: string;
      instructions: string;
      dueDate: string;
    },
  ) {
    return this.repo.create(schoolId, teacherUserId, input);
  }

  async recordView(
    schoolId: string,
    viewerUserId: string,
    viewerRole: "parent" | "student",
    homeworkId: string,
    studentId: string,
  ) {
    await this.repo.recordView(
      schoolId,
      viewerUserId,
      viewerRole,
      homeworkId,
      studentId,
    );
    return { ok: true };
  }

  listViews(schoolId: string, actorUserId: string, homeworkId: string) {
    return this.repo.listViews(schoolId, actorUserId, homeworkId);
  }
}
