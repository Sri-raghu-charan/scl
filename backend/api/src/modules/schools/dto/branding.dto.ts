import { z } from "zod";
import { hexColorSchema } from "@scl/shared";

export const updateBrandingSchema = z
  .object({
    accentColor: hexColorSchema,
    tagline: z.string().trim().max(120).optional(),
  })
  .strict();
