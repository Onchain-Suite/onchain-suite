import { describe, expect, it } from "vitest";

import {
  canSkipPasswordStep,
  extractTotpSecret,
  isCompleteTotpCode,
  sanitizeTotpCode,
  twoFactorErrorMessage,
} from "./two-factor";

describe("twoFactorErrorMessage", () => {
  it("prefers message, then statusText, code, status", () => {
    expect(twoFactorErrorMessage({ message: "bad", code: "X" }, "f")).toBe(
      "bad"
    );
    expect(twoFactorErrorMessage({ statusText: "Nope" }, "f")).toBe("Nope");
    expect(twoFactorErrorMessage({ code: "INVALID_PASSWORD" }, "f")).toBe(
      "2FA error: INVALID_PASSWORD"
    );
    expect(twoFactorErrorMessage({ status: 429 }, "f")).toBe(
      "Request failed (429)"
    );
  });

  it("reads Error instances", () => {
    expect(twoFactorErrorMessage(new Error("boom"), "f")).toBe("boom");
  });

  it("falls back for empty or non-object input", () => {
    for (const value of [null, undefined, "str", 5, {}, new Error("")]) {
      expect(twoFactorErrorMessage(value, "fallback")).toBe("fallback");
    }
  });
});

describe("sanitizeTotpCode", () => {
  it("strips non-digits and caps at six", () => {
    expect(sanitizeTotpCode("12a3-45 67890")).toBe("123456");
    expect(sanitizeTotpCode("abc")).toBe("");
    expect(sanitizeTotpCode("")).toBe("");
  });
});

describe("isCompleteTotpCode", () => {
  it("requires exactly six characters", () => {
    expect(isCompleteTotpCode("123456")).toBe(true);
    expect(isCompleteTotpCode("12345")).toBe(false);
    expect(isCompleteTotpCode("")).toBe(false);
  });
});

describe("extractTotpSecret", () => {
  it("reads the secret param", () => {
    expect(
      extractTotpSecret("otpauth://totp/App:me?secret=ABCD234&issuer=App")
    ).toBe("ABCD234");
  });

  it("returns empty for missing secret, empty or malformed URIs", () => {
    expect(extractTotpSecret("otpauth://totp/App:me?issuer=App")).toBe("");
    expect(extractTotpSecret("")).toBe("");
    expect(extractTotpSecret("not a url")).toBe("");
  });
});

describe("canSkipPasswordStep", () => {
  it("only skips for enabling without a password", () => {
    expect(canSkipPasswordStep("enable", false)).toBe(true);
    expect(canSkipPasswordStep("enable", true)).toBe(false);
    expect(canSkipPasswordStep("disable", false)).toBe(false);
  });
});
