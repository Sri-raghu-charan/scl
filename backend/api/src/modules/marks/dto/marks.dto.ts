import { z } from "zod";
import { markEntrySchema, uuidSchema } from "@scl/shared";

export const createExamSchema = z
  .object({
    academicYearId: uuidSchema,
    name: z.string().trim().min(2).max(120),
    examDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  })
  .strict();

export const saveMarksDraftSchema = z
  .object({
    examSubjectId: uuidSchema,
    entries: z.array(markEntrySchema).min(1).max(200),
    reason: z.string().trim().max(240).optional(),
  })
  .strict();
