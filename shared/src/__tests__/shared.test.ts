import { describe, expect, it } from "vitest";
import {
  adjustAccentForAa,
  calculateFeeBalancePaisa,
  contrastRatio,
  createFeeEntrySchema,
  formatInr,
  formatIstDate,
  formatIstDateTime,
  fromPaisa,
  isStaffRole,
  isUuid,
  markEntrySchema,
  requiresMfa,
  sanitizeCsvCell,
  schoolRegistrationSchema,
  serializeCsvRow,
  stripFormulaPrefix,
  todayIstIsoDate,
  toPaisa,
  unifiedSignupSchema,
  uuidv7,
} from "../index.js";

describe("uuidv7", () => {
  it("generates valid RFC 9562 v7 UUIDs sorted by timestamp", () => {
    const a = uuidv7(1700000000000);
    const b = uuidv7(1700000005000);
    expect(isUuid(a)).toBe(true);
    expect(isUuid(b)).toBe(true);
    expect(a.split("-")[2]?.startsWith("7")).toBe(true);
    expect(b > a).toBe(true);
    expect(isUuid("not-a-uuid")).toBe(false);
  });
});

describe("date helpers (Asia/Kolkata)", () => {
  it("formats dates and datetimes in IST for English and Telugu", () => {
    const utc = "2026-01-01T20:00:00.000Z"; // 2026-01-02 01:30 IST
    expect(todayIstIsoDate(new Date(utc))).toBe("2026-01-02");
    expect(formatIstDate(utc, "en")).toContain("2026");
    expect(formatIstDate(utc, "te")).toContain("2026");
    expect(formatIstDateTime(utc, "en")).toContain("2026");
    expect(formatIstDateTime(new Date(utc), "te")).toContain("2026");
  });

  it("throws on invalid date", () => {
    expect(() => formatIstDate("invalid")).toThrow();
    expect(() => formatIstDateTime("invalid")).toThrow();
  });
});

describe("WCAG AA accent adjuster", () => {
  it("keeps compliant colors unchanged and shifts low-contrast accents to AA", () => {
    expect(adjustAccentForAa("#1F5C47", "#FFFFFF")).toBe("#1F5C47");
    const adjustedLight = adjustAccentForAa("#FFE600", "#FFFFFF");
    expect(contrastRatio(adjustedLight, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);

    const adjustedDark = adjustAccentForAa("#1F5C47", "#111715");
    expect(contrastRatio(adjustedDark, "#111715")).toBeGreaterThanOrEqual(4.5);
  });

  it("rejects malformed hex colors", () => {
    expect(() => adjustAccentForAa("green")).toThrow();
  });
});

describe("CSV formula-injection safety", () => {
  it("prefixes dangerous leading characters and escapes quotes/commas", () => {
    expect(sanitizeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(sanitizeCsvCell("+cmd|'/C calc'")).toBe("'+cmd|'/C calc'");
    expect(sanitizeCsvCell("-10+20")).toBe("'-10+20");
    expect(sanitizeCsvCell("@mention")).toBe("'@mention");
    expect(sanitizeCsvCell('a, "b"')).toBe('"a, ""b"""');
    expect(serializeCsvRow(["Ravi", "=1+1", null])).toBe("Ravi,'=1+1,");
    expect(stripFormulaPrefix("'=1+1")).toBe("=1+1");
  });
});

describe("money & fee ledger balance math", () => {
  it("computes exact balances with dues, concessions, receipts, and reversals", () => {
    const balance = calculateFeeBalancePaisa([
      { entryType: "due", amount: "10000.00" },
      { entryType: "reversal", amount: "500.00", reversesEntryType: "due" },
      { entryType: "concession", amount: "1500.50" },
      { entryType: "receipt", amount: "3000.25" },
      { entryType: "reversal", amount: "500.25", reversesEntryType: "receipt" },
    ]);
    expect(fromPaisa(balance)).toBe("5499.50");
    expect(formatInr(balance)).toContain("5,499.50");
    expect(formatInr(-5000n)).toContain("-");
    expect(fromPaisa(-500n)).toBe("-5.00");
    expect(toPaisa("0.01")).toBe(1n);
    expect(toPaisa(-10)).toBe(-1000n);
    expect(() => toPaisa("12.345")).toThrow();
  });
});

describe("roles & strict Zod schemas", () => {
  it("enforces MFA only for super_admin and school_owner and identifies staff roles", () => {
    expect(requiresMfa("super_admin")).toBe(true);
    expect(requiresMfa("school_owner")).toBe(true);
    expect(requiresMfa("teacher")).toBe(false);
    expect(isStaffRole("teacher")).toBe(true);
    expect(isStaffRole("principal")).toBe(true);
    expect(isStaffRole("parent")).toBe(false);
    expect(isStaffRole("student")).toBe(false);
  });

  it("requires email for non-student designations", () => {
    expect(
      unifiedSignupSchema.safeParse({
        schoolId: uuidv7(),
        designation: "teacher",
        fullName: "Ravi",
        password: "StrongPassword123",
      }).success,
    ).toBe(false);
  });

  it("rejects unknown fields on strict schemas", () => {
    const res = schoolRegistrationSchema.safeParse({
      schoolName: "Zilla Parishad High School",
      address: "Main Road, Guntur, AP",
      managerName: "Rama Rao",
      email: "owner@example.edu.in",
      password: "StrongPassword123",
      role: "super_admin",
    });
    expect(res.success).toBe(false);
  });

  it("enforces admissionNo for parent/student signup and absent != zero for marks", () => {
    expect(
      unifiedSignupSchema.safeParse({
        schoolId: uuidv7(),
        designation: "parent",
        fullName: "Lakshmi",
        email: "lakshmi@example.com",
        password: "StrongPassword123",
      }).success,
    ).toBe(false);

    expect(
      markEntrySchema.safeParse({
        studentId: uuidv7(),
        score: 0,
        isAbsent: true,
        version: 0,
      }).success,
    ).toBe(false);

    expect(
      markEntrySchema.safeParse({
        studentId: uuidv7(),
        score: null,
        isAbsent: true,
        version: 0,
      }).success,
    ).toBe(true);

    expect(
      createFeeEntrySchema.safeParse({
        studentId: uuidv7(),
        academicYearId: uuidv7(),
        entryType: "reversal",
        amount: "100.00",
        description: "Correction",
      }).success,
    ).toBe(false);
  });
});
