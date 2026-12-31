import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { AuditService } from "../audit/audit.service.js";
import { FeesRepository } from "./fees.repository.js";

@Injectable()
export class FeesService {
  constructor(
    private readonly repo: FeesRepository,
    private readonly audit: AuditService,
  ) {}

  getStudentLedger(schoolId: string, userId: string, studentId: string) {
    return this.repo.getStudentLedger(schoolId, userId, studentId);
  }

  async recordEntry(
    schoolId: string,
    actorUserId: string,
    input: {
      studentId: string;
      academicYearId: string;
      entryType: "due" | "concession" | "receipt" | "reversal";
      amount: string;
      description: string;
      receiptNo?: string;
      dueDate?: string;
      reversesEntryId?: string;
    },
    idempotencyKey?: string,
    requestId?: string,
  ) {
    const saved = await this.repo.appendEntry(schoolId, actorUserId, {
      ...input,
      idempotencyKey,
    });
    await this.audit.record({
      schoolId,
      actorUserId,
      action: `fees.entry.${input.entryType}`,
      entityType: "student_fee_ledger",
      entityId: saved.id,
      requestId,
      metadata: { amount: input.amount },
    });
    return saved;
  }

  async reverseEntry(
    schoolId: string,
    actorUserId: string,
    entryId: string,
    reason: string,
    requestId?: string,
  ) {
    const original = await this.repo.findEntryById(
      schoolId,
      actorUserId,
      entryId,
    );
    if (!original)
      throw new NotFoundException({
        title: "Fee entry not found",
        code: "NOT_FOUND",
      });
    if (original.entry_type === "reversal") {
      throw new BadRequestException({
        title: "Cannot reverse a reversal entry",
        code: "INVALID_REVERSAL",
      });
    }
    return this.recordEntry(
      schoolId,
      actorUserId,
      {
        studentId: original.student_id,
        academicYearId: original.academic_year_id,
        entryType: "reversal",
        amount: original.amount,
        description: `Reversal: ${reason}`,
        reversesEntryId: original.id,
      },
      undefined,
      requestId,
    );
  }

  getSummary(schoolId: string, userId: string) {
    return this.repo.getSummary(schoolId, userId);
  }
}
