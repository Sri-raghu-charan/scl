import { z } from "zod";
import {
  createThreadSchema,
  updateThreadStatusSchema,
  uuidSchema,
} from "@scl/shared";

export const addMessageSchema = z
  .object({ body: z.string().trim().min(1).max(4000) })
  .strict();
export const createAnnouncementSchema = z
  .object({
    sectionId: uuidSchema.optional(),
    title: z.string().trim().min(2).max(160),
    body: z.string().trim().min(2).max(4000),
  })
  .strict();

export { createThreadSchema, updateThreadStatusSchema };
