import { z } from "zod";
import { uuidSchema } from "@scl/shared";

export const createHomeworkBodySchema = z
  .object({
    academicYearId: uuidSchema,
    sectionId: uuidSchema,
    subjectId: uuidSchema,
    title: z.string().trim().min(2).max(160),
    instructions: z.string().trim().min(1).max(4000),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .strict();

export const recordHomeworkViewSchema = z
  .object({
    studentId: uuidSchema,
  })
  .strict();
