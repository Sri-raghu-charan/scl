import { describe, expect, it } from "vitest";
import { CommunicationPolicy } from "./communication.policy.js";

describe("CommunicationPolicy", () => {
  const policy = new CommunicationPolicy();

  it("hides internal notes strictly from parents, students, and super_admin", () => {
    expect(policy.canViewInternalNotes("parent")).toBe(false);
    expect(policy.canViewInternalNotes("student")).toBe(false);
    expect(policy.canViewInternalNotes("super_admin")).toBe(false);
    expect(policy.canViewInternalNotes("teacher")).toBe(true);
    expect(policy.canViewInternalNotes("principal")).toBe(true);
  });

  it("restricts announcements to school_owner, principal, and teacher", () => {
    expect(policy.canPostAnnouncement("principal")).toBe(true);
    expect(policy.canPostAnnouncement("teacher")).toBe(true);
    expect(policy.canPostAnnouncement("parent")).toBe(false);
    expect(policy.canPostAnnouncement("student")).toBe(false);
  });
});
