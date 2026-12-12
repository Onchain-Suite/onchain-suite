import { describe, expect, it } from "vitest";

import { canEditOrgSettings } from "./org-role";

describe("canEditOrgSettings", () => {
  it("allows owners and admins", () => {
    expect(canEditOrgSettings("OWNER")).toBe(true);
    expect(canEditOrgSettings("ADMIN")).toBe(true);
  });

  it("denies editors and viewers", () => {
    expect(canEditOrgSettings("EDITOR")).toBe(false);
    expect(canEditOrgSettings("VIEWER")).toBe(false);
  });

  it("denies an unknown role", () => {
    expect(canEditOrgSettings(null)).toBe(false);
    expect(canEditOrgSettings(undefined)).toBe(false);
  });

  it("is case sensitive: a lowercase role is not a role", () => {
    expect(canEditOrgSettings("owner" as never)).toBe(false);
    expect(canEditOrgSettings("" as never)).toBe(false);
  });
});
