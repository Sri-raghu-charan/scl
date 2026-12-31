import { Injectable, NotFoundException } from "@nestjs/common";
import type { Role } from "@scl/shared";
import { MarksPolicy } from "./marks.policy.js";
import { MarksRepository } from "./marks.repository.js";

@Injectable()
export class MarksService {
  constructor(
    private readonly repo: MarksRepository,
    private readonly policy: MarksPolicy,
  ) {}

  listExams(schoolId: string, userId: string, role: Role) {
    return this.repo.listExams(
      schoolId,
      userId,
      this.policy.allowsDraftVisibility(role),
    );
  }

  createExam(
    schoolId: string,
    userId: string,
    input: { academicYearId: string; name: string; examDate?: string },
  ) {
    return this.repo.createExam(schoolId, userId, input);
  }

  saveDraft(
    schoolId: string,
    actorUserId: string,
    examSubjectId: string,
    entries: Array<{
      studentId: string;
      score: number | null;
      isAbsent: boolean;
      version: number;
    }>,
    reason?: string,
  ) {
    return this.repo.upsertDraftMarks(
      schoolId,
      actorUserId,
      examSubjectId,
      entries,
      reason,
    );
  }

  async publish(schoolId: string, actorUserId: string, examId: string) {
    const res = await this.repo.publishExam(schoolId, actorUserId, examId);
    if (!res)
      throw new NotFoundException({
        title: "Exam not found",
        code: "NOT_FOUND",
      });
    return res;
  }

  getStudentProgress(schoolId: string, userId: string, studentId: string) {
    return this.repo.getStudentProgress(schoolId, userId, studentId);
  }
}
