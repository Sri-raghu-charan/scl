import { z } from "zod";

export const suspendSchoolSchema = z
  .object({
    reason: z.string().trim().min(3).max(400),
  })
  .strict();

export const replyFeedbackSchema = z
  .object({
    reply: z.string().trim().min(2).max(2000),
  })
  .strict();
