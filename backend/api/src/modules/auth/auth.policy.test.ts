import { describe, expect, it } from "vitest";
import { AuthPolicy } from "./auth.policy.js";

describe("AuthPolicy", () => {
  const policy = new AuthPolicy();

  it("requires MFA strictly for super_admin and school_owner", () => {
    expect(policy.needsMfa("super_admin")).toBe(true);
    expect(policy.needsMfa("school_owner")).toBe(true);
    expect(policy.needsMfa("principal")).toBe(false);
    expect(policy.needsMfa("parent")).toBe(false);
  });

  it("restricts who can approve each designation", () => {
    expect(policy.canApproveDesignation("school_owner", "principal")).toBe(
      true,
    );
    expect(policy.canApproveDesignation("principal", "principal")).toBe(false);
    expect(policy.canApproveDesignation("principal", "teacher")).toBe(true);
    expect(policy.canApproveDesignation("teacher", "teacher")).toBe(false);
    expect(policy.canApproveDesignation("teacher", "parent")).toBe(true);
    expect(policy.canApproveDesignation("parent", "student")).toBe(false);
  });
});
