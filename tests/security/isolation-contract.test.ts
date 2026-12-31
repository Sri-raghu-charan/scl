import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(process.cwd(), "..");

describe("Static security & isolation contracts", () => {
  const rlsSql = readFileSync(
    path.join(root, "database/policies/0002_rls_policies.sql"),
    "utf8",
  );
  const feesController = readFileSync(
    path.join(root, "backend/api/src/modules/fees/fees.controller.ts"),
    "utf8",
  );
  const commRepo = readFileSync(
    path.join(
      root,
      "backend/api/src/modules/communication/communication.repository.ts",
    ),
    "utf8",
  );

  it("forces RLS on every tenant table and revokes student/marks/fees/messages from platform_admin", () => {
    expect(rlsSql).toContain("ENABLE ROW LEVEL SECURITY");
    expect(rlsSql).toContain("FORCE ROW LEVEL SECURITY");
    expect(rlsSql).toContain("safe_current_uuid(''app.school_id'')");
    for (const forbidden of [
      "students",
      "marks",
      "student_fee_ledger",
      "thread_messages",
      "thread_internal_notes",
      "homework",
    ]) {
      expect(rlsSql).toMatch(
        new RegExp(
          `REVOKE ALL ON[\\s\\S]*\\b${forbidden}\\b[\\s\\S]*FROM platform_admin`,
        ),
      );
    }
  });

  it("keeps fees display-only with zero online payment endpoints", () => {
    expect(feesController.toLowerCase()).not.toContain("/pay");
    expect(feesController.toLowerCase()).not.toContain("razorpay");
    expect(feesController.toLowerCase()).not.toContain("stripe");
  });

  it("hides teacher complaints from the named teacher in communication queries", () => {
    expect(commRepo).toContain(
      "about_teacher_user_id IS NULL OR about_teacher_user_id <>",
    );
  });
});
