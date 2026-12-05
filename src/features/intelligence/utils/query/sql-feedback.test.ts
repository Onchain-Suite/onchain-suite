import { describe, expect, it } from "vitest";

import { invalidQueryToast, toValidationIssue } from "./sql-feedback";

describe("toValidationIssue", () => {
  it("prefers the error message", () => {
    expect(toValidationIssue(new Error("boom"), undefined)).toBe("boom");
    expect(toValidationIssue("x", undefined)).toBe("Failed to validate query");
  });

  it("joins suggestions for an invalid response", () => {
    expect(
      toValidationIssue(null, { valid: false, suggestions: ["a", " ", "b"] })
    ).toBe("a b");
  });

  it("falls back to a generic tweak message", () => {
    expect(toValidationIssue(null, { valid: false })).toBe(
      "Query needs a tweak before it can run."
    );
  });

  it("is null for a valid response or no data", () => {
    expect(toValidationIssue(null, { valid: true })).toBeNull();
    expect(toValidationIssue(null, undefined)).toBeNull();
  });
});

describe("invalidQueryToast", () => {
  it("uses suggestions when present", () => {
    expect(invalidQueryToast({ suggestions: ["fix it"] })).toBe("fix it");
    expect(invalidQueryToast({ suggestions: [] })).toBe(
      "Query needs a tweak before it can run."
    );
  });
});
