import { describe, expect, it } from "vitest";
import { MarksPolicy } from "./marks.policy.js";

describe("MarksPolicy", () => {
  const policy = new MarksPolicy();

  it("allows only teacher and principal to enter marks", () => {
    expect(policy.canEnterMarks("teacher")).toBe(true);
    expect(policy.canEnterMarks("principal")).toBe(true);
    expect(policy.canEnterMarks("parent")).toBe(false);
    expect(policy.canEnterMarks("student")).toBe(false);
    expect(policy.canEnterMarks("office_admin")).toBe(false);
  });

  it("allows only principal and school_owner to publish", () => {
    expect(policy.canPublish("principal")).toBe(true);
    expect(policy.canPublish("school_owner")).toBe(true);
    expect(policy.canPublish("teacher")).toBe(false);
    expect(policy.canPublish("student")).toBe(false);
  });

  it("hides draft marks from parents and students", () => {
    expect(policy.allowsDraftVisibility("teacher")).toBe(true);
    expect(policy.allowsDraftVisibility("parent")).toBe(false);
    expect(policy.allowsDraftVisibility("student")).toBe(false);
  });
});
