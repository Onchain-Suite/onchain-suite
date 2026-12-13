import { describe, expect, it } from "vitest";

import { normalizeUserProfile } from "./user-profile-normalize";

describe("normalizeUserProfile", () => {
  it("unwraps the envelope and user, falling back to the session user", () => {
    const result = normalizeUserProfile(
      {
        data: { user: { name: "Ada Lovelace Byron", twoFactorEnabled: "on" } },
      },
      { email: "ada@example.com" },
      "UTC"
    );
    expect(result.fullName).toBe("Ada Lovelace Byron");
    expect(result.firstName).toBe("Ada");
    expect(result.lastName).toBe("Lovelace Byron");
    expect(result.email).toBe("ada@example.com");
    expect(result.timezone).toBe("UTC");
    expect(result.twoFactorEnabled).toBe(true);
  });

  it("resolves preferences from root keys and nested containers", () => {
    const result = normalizeUserProfile(
      {
        marketingEmails: "no",
        preferences: { tipsEmails: true, zk_integration: 1 },
      },
      null,
      "UTC"
    );
    expect(result.preferences).toEqual([
      { id: "tips", label: "Tips and best practices", value: true },
      {
        id: "marketing",
        label: "Marketing and promotional emails",
        value: false,
        payloadKey: "marketingEmails",
      },
      { id: "zkIntegration", label: "ZK integration", value: true },
    ]);
  });

  it("returns empty defaults for a non-object payload", () => {
    const result = normalizeUserProfile(null, null, "UTC");
    expect(result.fullName).toBe("");
    expect(result.preferences).toEqual([]);
    expect(result.twoFactorEnabled).toBe(false);
  });
});
