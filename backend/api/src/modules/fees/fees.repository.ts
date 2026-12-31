import { Injectable } from "@nestjs/common";
import { calculateFeeBalancePaisa, fromPaisa, uuidv7 } from "@scl/shared";
import { DatabaseService } from "../../infrastructure/database.service.js";

@Injectable()
export class FeesRepository {
  constructor(private readonly db: DatabaseService) {}

  async getStudentLedger(schoolId: string, userId: string, studentId: string) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query<{
        id: string;
        entry_type: "due" | "concession" | "receipt" | "reversal";
        amount: string;
        description: string;
        receipt_no: string | null;
        due_date: string | null;
        reverses_entry_id: string | null;
        reverses_entry_type: "due" | "concession" | "receipt" | null;
        created_at: Date;
      }>(
        `SELECT l.id, l.entry_type, l.amount::text, l.description, l.receipt_no, l.due_date::text,
                l.reverses_entry_id, orig.entry_type AS reverses_entry_type, l.created_at
         FROM student_fee_ledger l
         LEFT JOIN student_fee_ledger orig ON orig.school_id = l.school_id AND orig.id = l.reverses_entry_id
         WHERE l.student_id = $1
         ORDER BY l.created_at ASC`,
        [studentId],
      );

      const balancePaisa = calculateFeeBalancePaisa(
        r.rows.map((row) => ({
          entryType: row.entry_type,
          amount: row.amount,
          reversesEntryType: row.reverses_entry_type,
        })),
      );

      return {
        studentId,
        balance: fromPaisa(balancePaisa),
        entries: r.rows,
      };
    });
  }

  async appendEntry(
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
      idempotencyKey?: string;
    },
  ) {
    const id = uuidv7();
    await this.db.withTenantTx({ schoolId, userId: actorUserId }, async (c) => {
      await c.query(
        `INSERT INTO student_fee_ledger
           (id, school_id, student_id, academic_year_id, entry_type, amount, description, receipt_no, due_date, reverses_entry_id, idempotency_key, recorded_by_user_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (school_id, idempotency_key) DO NOTHING`,
        [
          id,
          schoolId,
          input.studentId,
          input.academicYearId,
          input.entryType,
          input.amount,
          input.description,
          input.receiptNo ?? null,
          input.dueDate ?? null,
          input.reversesEntryId ?? null,
          input.idempotencyKey ?? null,
          actorUserId,
        ],
      );
    });
    return { id, ...input };
  }

  async findEntryById(schoolId: string, userId: string, entryId: string) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query<{
        id: string;
        student_id: string;
        academic_year_id: string;
        entry_type: "due" | "concession" | "receipt" | "reversal";
        amount: string;
        description: string;
      }>(
        `SELECT id, student_id, academic_year_id, entry_type, amount::text, description
         FROM student_fee_ledger WHERE id = $1`,
        [entryId],
      );
      return r.rows[0] ?? null;
    });
  }

  async getSummary(schoolId: string, userId: string) {
    return this.db.withTenantTx({ schoolId, userId }, async (c) => {
      const r = await c.query<{ entry_type: string; total: string }>(
        `SELECT entry_type, COALESCE(SUM(amount), 0)::text AS total
         FROM student_fee_ledger GROUP BY entry_type`,
      );
      return r.rows;
    });
  }
}
