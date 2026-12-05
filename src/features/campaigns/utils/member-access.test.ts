import { describe, expect, it } from "vitest";

import { canMemberDo, normalizeCurrentMemberAccess } from "./member-access";

describe("normalizeCurrentMemberAccess", () => {
  const payload = {
    data: [
      { email: "a@x.com", role: "Admin", permissions: { canSendEmail: "yes" } },
      { userId: "u2", email: "b@x.com", enabled: "disabled" },
    ],
  };

  it("matches the session user by email, case-insensitively", () => {
    const access = normalizeCurrentMemberAccess(payload, { email: "A@x.com" });
    expect(access?.roleLabel).toBe("Admin");
    expect(access?.permissions?.canSendEmail).toBe(true);
    expect(access?.permissions?.canLaunchCampaigns).toBe(false);
    expect(access?.isEnabled).toBe(true);
  });

  it("matches by user id and reads the enabled flag", () => {
    const access = normalizeCurrentMemberAccess(payload, { id: "u2" });
    expect(access?.isEnabled).toBe(false);
    expect(access?.roleLabel).toBe("Viewer");
  });

  it("returns null without a session identity or a match", () => {
    expect(normalizeCurrentMemberAccess(payload, undefined)).toBeNull();
    expect(
      normalizeCurrentMemberAccess(payload, { email: "z@x.com" })
    ).toBeNull();
  });
});

describe("canMemberDo", () => {
  it("allows when access is unknown", () => {
    expect(canMemberDo(undefined, "canSendEmail")).toBe(true);
  });

  it("blocks a disabled member and an explicit false permission", () => {
    const base = { id: "1", email: "", roleLabel: "x", isEnabled: true };
    expect(canMemberDo({ ...base, isEnabled: false }, "canSendEmail")).toBe(
      false
    );
    expect(
      canMemberDo(
        {
          ...base,
          permissions: {
            canManageMembers: false,
            canManageSenderIdentities: false,
            canEditCampaigns: false,
            canSendEmail: false,
            canLaunchCampaigns: true,
            canViewSettings: false,
          },
        },
        "canSendEmail"
      )
    ).toBe(false);
  });
});
