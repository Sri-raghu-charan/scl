import { z } from "zod";
import { createFeeEntrySchema } from "@scl/shared";

export const reverseFeeEntrySchema = z
  .object({
    reason: z.string().trim().min(3).max(240),
  })
  .strict();

export { createFeeEntrySchema };
