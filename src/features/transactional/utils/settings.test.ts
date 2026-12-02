import { describe, expect, it } from "vitest";

import {
  clampRetention,
  parseRetentionForm,
  parseRetentionInput,
  settingsPatch,
} from "./settings";

describe("clampRetention", () => {
  it("keeps stored values inside the API's ranges", () => {
    expect(clampRetention("body_retention_days", 7)).toBe(7);
    expect(clampRetention("body_retention_days", 0)).toBe(1);
    expect(clampRetention("body_retention_days", 99)).toBe(30);
    expect(clampRetention("log_retention_days", 10)).toBe(30);
    expect(clampRetention("log_retention_days", 400)).toBe(365);
    expect(clampRetention("log_retention_days", 90.6)).toBe(91);
  });

  it("falls back to the default for anything that isn't a number", () => {
    for (const bad of [undefined, null, "7", Number.NaN, Infinity]) {
      expect(clampRetention("body_retention_days", bad)).toBe(30);
      expect(clampRetention("log_retention_days", bad)).toBe(365);
    }
  });
});

describe("parseRetentionInput", () => {
  it("accepts whole days in range and says the range otherwise", () => {
    expect(parseRetentionInput("body_retention_days", " 14 ")).toEqual({
      ok: true,
      days: 14,
    });
    expect(parseRetentionInput("body_retention_days", "31")).toEqual({
      ok: false,
      error: "Must be between 1 and 30 days.",
    });
    for (const bad of ["", "7.5", "-1", "1e2", "ten", "99999"]) {
      expect(parseRetentionInput("log_retention_days", bad).ok).toBe(false);
    }
  });
});

describe("parseRetentionForm / settingsPatch", () => {
  it("parses both fields, or reports each one that is wrong", () => {
    expect(
      parseRetentionForm({ body_retention_days: "7", log_retention_days: "90" })
    ).toEqual({
      ok: true,
      settings: { body_retention_days: 7, log_retention_days: 90 },
    });
    const bad = parseRetentionForm({
      body_retention_days: "0",
      log_retention_days: "20",
    });
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(Object.keys(bad.errors).sort()).toEqual([
        "body_retention_days",
        "log_retention_days",
      ]);
    }
  });

  it("sends only what changed", () => {
    const saved = { body_retention_days: 30, log_retention_days: 365 };
    expect(settingsPatch(saved, saved)).toEqual({});
    expect(
      settingsPatch(saved, { body_retention_days: 7, log_retention_days: 365 })
    ).toEqual({ body_retention_days: 7 });
  });
});
