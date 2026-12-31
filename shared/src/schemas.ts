import { z } from "zod";
import {
  FEE_ENTRY_TYPES,
  SIGNUP_DESIGNATIONS,
  THREAD_CATEGORIES,
  THREAD_STATUSES,
  THREAD_TARGETS,
} from "./roles.js";

export const uuidSchema = z.string().uuid();

export const emailSchema = z.string().trim().toLowerCase().email().max(254);

export const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .max(128, "Password must be at most 128 characters");

export const hexColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex color");

export const cursorPageQuerySchema = z
  .object({
    cursor: z.string().max(256).optional(),
    limit: z.coerce.number().int().min(1).max(100).default(25),
  })
  .strict();

export const schoolRegistrationSchema = z
  .object({
    schoolName: z.string().trim().min(2).max(160),
    address: z.string().trim().min(5).max(400),
    managerName: z.string().trim().min(2).max(120),
    email: emailSchema,
    password: passwordSchema,
  })
  .strict();

export const unifiedSignupSchema = z
  .object({
    schoolId: uuidSchema,
    designation: z.enum(SIGNUP_DESIGNATIONS),
    fullName: z.string().trim().min(2).max(120),
    email: emailSchema.optional(),
    password: passwordSchema,
    admissionNo: z.string().trim().min(1).max(64).optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (
      (val.designation === "parent" || val.designation === "student") &&
      !val.admissionNo
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["admissionNo"],
        message: "Admission number is required for parents and students",
      });
    }
    if (val.designation !== "student" && !val.email) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "Email is required for this designation",
      });
    }
  });

export const emailLoginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1).max(128),
  })
  .strict();

export const studentLoginSchema = z
  .object({
    schoolCode: z.string().trim().toUpperCase().min(2).max(24),
    admissionNo: z.string().trim().min(1).max(64),
    password: z.string().min(1).max(128),
  })
  .strict();

export const createHomeworkSchema = z
  .object({
    sectionId: uuidSchema,
    subjectId: uuidSchema,
    title: z.string().trim().min(2).max(160),
    instructions: z.string().trim().min(1).max(4000),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .strict();

export const markEntrySchema = z
  .object({
    studentId: uuidSchema,
    score: z.number().min(0).max(1000).nullable(),
    isAbsent: z.boolean(),
    version: z.number().int().min(0),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.isAbsent && val.score !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["score"],
        message: "Absent students must have a null score, not zero",
      });
    }
  });

export const createFeeEntrySchema = z
  .object({
    studentId: uuidSchema,
    academicYearId: uuidSchema,
    entryType: z.enum(FEE_ENTRY_TYPES),
    amount: z.string().regex(/^\d{1,10}(\.\d{1,2})?$/),
    description: z.string().trim().min(2).max(240),
    receiptNo: z.string().trim().max(64).optional(),
    dueDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    reversesEntryId: uuidSchema.optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.entryType === "reversal" && !val.reversesEntryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reversesEntryId"],
        message: "Reversal entries must reference the original entry",
      });
    }
  });

export const createThreadSchema = z
  .object({
    studentId: uuidSchema.optional(),
    category: z.enum(THREAD_CATEGORIES),
    targetType: z.enum(THREAD_TARGETS),
    targetUserId: uuidSchema.optional(),
    aboutTeacherId: uuidSchema.optional(),
    subject: z.string().trim().min(2).max(160),
    body: z.string().trim().min(1).max(4000),
  })
  .strict();

export const updateThreadStatusSchema = z
  .object({
    status: z.enum(THREAD_STATUSES),
    assigneeUserId: uuidSchema.optional(),
  })
  .strict();

export const consentAcceptanceSchema = z
  .object({
    studentId: uuidSchema,
    consentVersionId: uuidSchema,
    verificationMethod: z.enum([
      "in_person_school",
      "verified_guardian_otp",
      "signed_form",
    ]),
  })
  .strict();

export const dpdpRequestSchema = z
  .object({
    studentId: uuidSchema.optional(),
    requestType: z.enum(["export", "correction", "deletion"]),
    details: z.string().trim().min(5).max(2000),
  })
  .strict();
