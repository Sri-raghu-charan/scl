import { z } from "zod";
import { uuidSchema } from "@scl/shared";

export const createYearSchema = z
  .object({
    label: z.string().trim().min(4).max(32),
    startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    isCurrent: z.boolean().default(false),
  })
  .strict();

export const createClassSchema = z
  .object({
    name: z.string().trim().min(1).max(64),
    sortOrder: z.number().int().min(0).max(200).default(0),
  })
  .strict();

export const createSectionSchema = z
  .object({
    classId: uuidSchema,
    name: z.string().trim().min(1).max(32),
  })
  .strict();

export const createSubjectSchema = z
  .object({
    code: z.string().trim().toUpperCase().min(1).max(24),
    nameEn: z.string().trim().min(1).max(80),
    nameTe: z.string().trim().max(80).optional(),
  })
  .strict();

export const createStudentSchema = z
  .object({
    admissionNo: z.string().trim().min(1).max(64),
    fullName: z.string().trim().min(2).max(120),
    academicYearId: uuidSchema,
    sectionId: uuidSchema,
    rollNo: z.string().trim().max(24).optional(),
  })
  .strict();

export const promoteStudentsSchema = z
  .object({
    fromAcademicYearId: uuidSchema,
    toAcademicYearId: uuidSchema,
    toSectionId: uuidSchema,
    studentIds: z.array(uuidSchema).min(1).max(200),
  })
  .strict();
