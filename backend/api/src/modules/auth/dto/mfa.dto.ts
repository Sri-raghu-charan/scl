import { z } from "zod";

export const mfaVerifySchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Enter a 6-digit code"),
  })
  .strict();
