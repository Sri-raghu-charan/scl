export const SCHOOL_ROLES = [
  "school_owner",
  "principal",
  "office_admin",
  "teacher",
  "parent",
  "student",
] as const;

export type SchoolRole = (typeof SCHOOL_ROLES)[number];

export const PLATFORM_ROLES = ["super_admin"] as const;
export type PlatformRole = (typeof PLATFORM_ROLES)[number];

export const ALL_ROLES = [...PLATFORM_ROLES, ...SCHOOL_ROLES] as const;
export type Role = (typeof ALL_ROLES)[number];

export const ROLE_LABELS: Record<Role, { en: string; te: string }> = {
  super_admin: { en: "Super Admin", te: "సూపర్ అడ్మిన్" },
  school_owner: { en: "Chairman / Correspondent", te: "చైర్మన్ / కరస్పాండెంట్" },
  principal: { en: "Principal", te: "ప్రధానోపాధ్యాయులు" },
  office_admin: { en: "Office Admin", te: "ఆఫీస్ అడ్మిన్" },
  teacher: { en: "Teacher", te: "ఉపాధ్యాయులు" },
  parent: { en: "Parent / Guardian", te: "తల్లిదండ్రులు / సంరక్షకులు" },
  student: { en: "Student", te: "విద్యార్థి" },
};

export const SIGNUP_DESIGNATIONS = [
  "principal",
  "office_admin",
  "teacher",
  "parent",
  "student",
] as const;

export type SignupDesignation = (typeof SIGNUP_DESIGNATIONS)[number];

export const LOCALES = ["en", "te"] as const;
export type Locale = (typeof LOCALES)[number];

export const SCHOOL_STATUSES = [
  "pending",
  "active",
  "suspended",
  "rejected",
] as const;
export type SchoolStatus = (typeof SCHOOL_STATUSES)[number];

export const THREAD_CATEGORIES = ["query", "concern", "feedback"] as const;
export type ThreadCategory = (typeof THREAD_CATEGORIES)[number];

export const THREAD_TARGETS = [
  "class_teacher",
  "subject_teacher",
  "management",
] as const;
export type ThreadTarget = (typeof THREAD_TARGETS)[number];

export const THREAD_STATUSES = [
  "open",
  "seen",
  "assigned",
  "in_progress",
  "resolved",
  "reopened",
] as const;
export type ThreadStatus = (typeof THREAD_STATUSES)[number];

export const FEE_ENTRY_TYPES = [
  "due",
  "concession",
  "receipt",
  "reversal",
] as const;
export type FeeEntryType = (typeof FEE_ENTRY_TYPES)[number];

export function requiresMfa(role: Role): boolean {
  return role === "super_admin" || role === "school_owner";
}

export function isStaffRole(role: Role): boolean {
  return (
    role === "school_owner" ||
    role === "principal" ||
    role === "office_admin" ||
    role === "teacher"
  );
}
