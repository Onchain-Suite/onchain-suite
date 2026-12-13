import { describe, expect, it } from "vitest";

import type { IdentitySecretStatus } from "./inapp-identity";
import {
  hasPublishableKeys,
  identitySummary,
  isIdentityConfigured,
  keysSummary,
  originsSummary,
} from "./inapp-summary";

const identity = (production: boolean, development: boolean) =>
  ({
    production: { configured: production, hint: null, rotatedAt: null },
    development: { configured: development, hint: null, rotatedAt: null },
  }) satisfies IdentitySecretStatus;

describe("hasPublishableKeys", () => {
  it("is true when either environment has a key", () => {
    expect(hasPublishableKeys({ production: "pk_live_1" })).toBe(true);
    expect(hasPublishableKeys({ test: "pk_test_1" })).toBe(true);
  });

  it("is false for no keys or empty strings", () => {
    expect(hasPublishableKeys({})).toBe(false);
    expect(hasPublishableKeys({ production: "", test: "" })).toBe(false);
  });
});

describe("isIdentityConfigured", () => {
  it("is false while the status is unknown", () => {
    expect(isIdentityConfigured(undefined)).toBe(false);
  });

  it("is true when any environment has a secret", () => {
    expect(isIdentityConfigured(identity(true, false))).toBe(true);
    expect(isIdentityConfigured(identity(false, true))).toBe(true);
    expect(isIdentityConfigured(identity(false, false))).toBe(false);
  });
});

describe("summaries", () => {
  it("names the keys state", () => {
    expect(keysSummary(true)).toBe("Publishable keys configured");
    expect(keysSummary(false)).toBe("Publishable keys unavailable");
  });

  it("pluralises the origin count, including zero", () => {
    expect(originsSummary(0)).toBe("0 origins configured");
    expect(originsSummary(1)).toBe("1 origin configured");
    expect(originsSummary(2)).toBe("2 origins configured");
  });

  it("names the identity secret state", () => {
    expect(identitySummary(true)).toBe("User signing secret configured");
    expect(identitySummary(false)).toBe("No user signing secret yet");
  });
});
