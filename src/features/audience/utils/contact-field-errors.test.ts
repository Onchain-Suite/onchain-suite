import { describe, expect, it } from "vitest";

import {
  contactFieldErrorMessage,
  readContactFieldError,
} from "./contact-field-errors";

const axiosError = (status: number, data: unknown) => ({
  response: { status, data },
});

describe("readContactFieldError", () => {
  it("reads code and count at the body root", () => {
    const info = readContactFieldError(
      axiosError(409, { code: "FIELD_TYPE_CHANGE_CONFLICT", count: 12 })
    );
    expect(info).toMatchObject({
      status: 409,
      code: "FIELD_TYPE_CHANGE_CONFLICT",
      count: 12,
    });
  });

  it("reads the app envelope's nested error, per-key errors included", () => {
    const info = readContactFieldError(
      axiosError(400, {
        success: false,
        error: {
          code: "FIELD_VALUE_INVALID",
          message: "bad",
          errors: [{ key: "points", reason: "Expected a number" }, { nope: 1 }],
        },
      })
    );
    expect(info.code).toBe("FIELD_VALUE_INVALID");
    expect(info.errors).toEqual([
      { key: "points", reason: "Expected a number" },
    ]);
  });

  it("survives a non-HTTP error", () => {
    expect(readContactFieldError(new Error("offline"))).toMatchObject({
      status: null,
      code: null,
      count: null,
      errors: [],
    });
  });
});

describe("contactFieldErrorMessage", () => {
  it("explains a type-change conflict with the count", () => {
    const msg = contactFieldErrorMessage(
      readContactFieldError(
        axiosError(409, { code: "FIELD_TYPE_CHANGE_CONFLICT", count: 3 })
      )
    );
    expect(msg).toContain("3 contacts have values");
    expect(msg).toContain("not changed");
  });

  it("uses the singular for one contact", () => {
    const msg = contactFieldErrorMessage(
      readContactFieldError(
        axiosError(409, { code: "FIELD_TYPE_CHANGE_CONFLICT", count: 1 })
      )
    );
    expect(msg).toContain("1 contact has a value");
  });

  it("has a sentence for every create code", () => {
    for (const code of [
      "FIELD_KEY_RESERVED",
      "FIELD_KEY_INVALID",
      "FIELD_LIMIT_REACHED",
      "FIELD_DEFAULT_INVALID",
      "FIELD_KEY_EXISTS",
    ]) {
      const msg = contactFieldErrorMessage(
        readContactFieldError(axiosError(400, { code }))
      );
      expect(msg.length).toBeGreaterThan(20);
      expect(msg).not.toContain(String.fromCharCode(0x2014));
    }
  });

  it("names the role on a 403", () => {
    expect(
      contactFieldErrorMessage(readContactFieldError(axiosError(403, {})))
    ).toContain("owners and admins");
  });
});
