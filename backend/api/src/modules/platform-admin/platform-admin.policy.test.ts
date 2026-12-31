import { describe, expect, it } from "vitest";
import { PlatformAdminPolicy } from "./platform-admin.policy.js";

describe("PlatformAdminPolicy", () => {
  const policy = new PlatformAdminPolicy();

  it("allows strictly super_admin", () => {
    expect(policy.isSuperAdmin("super_admin")).toBe(true);
    expect(policy.isSuperAdmin("school_owner")).toBe(false);
    expect(policy.isSuperAdmin("principal")).toBe(false);
    expect(policy.isSuperAdmin("parent")).toBe(false);
  });
});
