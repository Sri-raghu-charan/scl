import { describe, expect, it } from "vitest";
import { FeesPolicy } from "./fees.policy.js";

describe("FeesPolicy", () => {
  const policy = new FeesPolicy();

  it("allows only office_admin, principal, and school_owner to record entries", () => {
    expect(policy.canRecord("office_admin")).toBe(true);
    expect(policy.canRecord("principal")).toBe(true);
    expect(policy.canRecord("school_owner")).toBe(true);
    expect(policy.canRecord("teacher")).toBe(false);
    expect(policy.canRecord("parent")).toBe(false);
    expect(policy.canRecord("student")).toBe(false);
  });
});
