import { z } from "zod";
import { uuidSchema } from "@scl/shared";

export const approveSignupSchema = z
  .object({
    studentId: uuidSchema.optional(),
  })
  .strict();

export const rejectSignupSchema = z
  .object({
    reason: z.string().trim().min(2).max(400),
  })
  .strict();
