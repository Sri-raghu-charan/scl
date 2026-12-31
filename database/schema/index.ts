import {
  bigint,
  boolean,
  date,
  integer,
  jsonb,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const schools = pgTable("schools", {
  id: uuid("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  status: text("status").notNull().default("pending"),
  suspendedReason: text("suspended_reason"),
  storageBytes: bigint("storage_bytes", { mode: "number" })
    .notNull()
    .default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  email: text("email").unique(),
  fullName: text("full_name").notNull(),
  phone: text("phone"),
  locale: text("locale").notNull().default("en"),
  isSuperAdmin: boolean("is_super_admin").notNull().default(false),
  status: text("status").notNull().default("active"),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const schoolMemberships = pgTable("school_memberships", {
  id: uuid("id").primaryKey(),
  schoolId: uuid("school_id").notNull(),
  userId: uuid("user_id").notNull(),
  role: text("role").notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const academicYears = pgTable("academic_years", {
  id: uuid("id").primaryKey(),
  schoolId: uuid("school_id").notNull(),
  label: text("label").notNull(),
  startsOn: date("starts_on").notNull(),
  endsOn: date("ends_on").notNull(),
  isCurrent: boolean("is_current").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const students = pgTable("students", {
  id: uuid("id").primaryKey(),
  schoolId: uuid("school_id").notNull(),
  userId: uuid("user_id"),
  admissionNo: text("admission_no").notNull(),
  fullName: text("full_name").notNull(),
  dateOfBirth: date("date_of_birth"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const homework = pgTable("homework", {
  id: uuid("id").primaryKey(),
  schoolId: uuid("school_id").notNull(),
  academicYearId: uuid("academic_year_id").notNull(),
  sectionId: uuid("section_id").notNull(),
  subjectId: uuid("subject_id").notNull(),
  teacherUserId: uuid("teacher_user_id").notNull(),
  title: text("title").notNull(),
  instructions: text("instructions").notNull(),
  dueDate: date("due_date").notNull(),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const homeworkAttachments = pgTable("homework_attachments", {
  id: uuid("id").primaryKey(),
  schoolId: uuid("school_id").notNull(),
  homeworkId: uuid("homework_id").notNull(),
  objectKey: text("object_key").notNull(),
  originalFilename: text("original_filename").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  slotIndex: smallint("slot_index").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const marks = pgTable("marks", {
  id: uuid("id").primaryKey(),
  schoolId: uuid("school_id").notNull(),
  examSubjectId: uuid("exam_subject_id").notNull(),
  studentId: uuid("student_id").notNull(),
  score: numeric("score", { precision: 6, scale: 2 }),
  isAbsent: boolean("is_absent").notNull().default(false),
  isDraft: boolean("is_draft").notNull().default(true),
  version: integer("version").notNull().default(1),
  enteredByUserId: uuid("entered_by_user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const studentFeeLedger = pgTable("student_fee_ledger", {
  id: uuid("id").primaryKey(),
  schoolId: uuid("school_id").notNull(),
  studentId: uuid("student_id").notNull(),
  academicYearId: uuid("academic_year_id").notNull(),
  entryType: text("entry_type").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  description: text("description").notNull(),
  receiptNo: text("receipt_no"),
  dueDate: date("due_date"),
  reversesEntryId: uuid("reverses_entry_id"),
  idempotencyKey: text("idempotency_key"),
  recordedByUserId: uuid("recorded_by_user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const threads = pgTable("threads", {
  id: uuid("id").primaryKey(),
  schoolId: uuid("school_id").notNull(),
  studentId: uuid("student_id"),
  createdByUserId: uuid("created_by_user_id").notNull(),
  targetType: text("target_type").notNull(),
  targetUserId: uuid("target_user_id"),
  assignedToUserId: uuid("assigned_to_user_id"),
  aboutTeacherUserId: uuid("about_teacher_user_id"),
  category: text("category").notNull(),
  subject: text("subject").notNull(),
  status: text("status").notNull().default("open"),
  lastMessageAt: timestamp("last_message_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey(),
  schoolId: uuid("school_id").notNull(),
  actorUserId: uuid("actor_user_id"),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: uuid("entity_id"),
  requestId: text("request_id"),
  metadata: jsonb("metadata").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
