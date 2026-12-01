import { describe, expect, it } from "vitest";

import {
  coerceFieldDraft,
  displayFieldValue,
  draftFromValue,
  isValidFieldKey,
  parseFieldDate,
  parseFieldOptions,
  readFieldValues,
  sameFieldValue,
  suggestFieldKey,
  toFieldDate,
} from "./contact-fields";

describe("suggestFieldKey", () => {
  it("snake-cases a label", () => {
    expect(suggestFieldKey("Passport status")).toBe("passport_status");
    expect(suggestFieldKey("  Waitlist   Rank! ")).toBe("waitlist_rank");
    expect(suggestFieldKey("Sign-up source")).toBe("sign_up_source");
  });

  it("folds accents and drops symbols", () => {
    expect(suggestFieldKey("Café ★ tier")).toBe("cafe_tier");
  });

  it("prefixes a label that starts with a digit", () => {
    expect(suggestFieldKey("2024 points")).toBe("field_2024_points");
  });

  it("returns empty for a label with nothing usable", () => {
    expect(suggestFieldKey("")).toBe("");
    expect(suggestFieldKey("!!! ★")).toBe("");
  });

  it("caps at 64 characters without a trailing underscore", () => {
    const key = suggestFieldKey(`${"a".repeat(63)} b`);
    expect(key.length).toBeLessThanOrEqual(64);
    expect(key.endsWith("_")).toBe(false);
    expect(isValidFieldKey(key)).toBe(true);
  });

  it("always suggests a key the backend pattern accepts", () => {
    for (const label of ["Points", "Stamps", "x", "9", "Ü-ber Rank 2", "a_b"]) {
      const key = suggestFieldKey(label);
      if (key) expect(isValidFieldKey(key)).toBe(true);
    }
  });
});

describe("isValidFieldKey", () => {
  it("mirrors ^[a-z][a-z0-9_]{0,63}$", () => {
    expect(isValidFieldKey("points")).toBe(true);
    expect(isValidFieldKey("p")).toBe(true);
    expect(isValidFieldKey("a".repeat(64))).toBe(true);
    expect(isValidFieldKey("a".repeat(65))).toBe(false);
    expect(isValidFieldKey("Points")).toBe(false);
    expect(isValidFieldKey("_points")).toBe(false);
    expect(isValidFieldKey("1points")).toBe(false);
    expect(isValidFieldKey("passport-status")).toBe(false);
  });
});

describe("parseFieldOptions", () => {
  it("splits on commas and new lines, trims, and dedupes", () => {
    expect(parseFieldOptions("pending, issued\nexpired,, issued ")).toEqual([
      "pending",
      "issued",
      "expired",
    ]);
  });
});

describe("dates", () => {
  it("reads YYYY-MM-DD as a local calendar day", () => {
    const d = parseFieldDate("2026-03-01");
    expect(d?.getFullYear()).toBe(2026);
    expect(d?.getMonth()).toBe(2);
    expect(d?.getDate()).toBe(1);
  });

  it("round-trips a local day", () => {
    expect(toFieldDate(new Date(2026, 0, 9))).toBe("2026-01-09");
  });

  it("rejects garbage", () => {
    expect(parseFieldDate("not a date")).toBeNull();
  });
});

describe("displayFieldValue", () => {
  it("shows empty as the dash marker", () => {
    expect(displayFieldValue("text", null)).toEqual({ kind: "empty" });
    expect(displayFieldValue("number", undefined)).toEqual({ kind: "empty" });
    expect(displayFieldValue("text", "  ")).toEqual({ kind: "empty" });
  });

  it("locale-formats numbers", () => {
    expect(displayFieldValue("number", 1234.5)).toEqual({
      kind: "number",
      text: (1234.5).toLocaleString(undefined, { maximumFractionDigits: 6 }),
    });
    expect(displayFieldValue("number", 0)).toMatchObject({ kind: "number" });
  });

  it("shows booleans as Yes/No", () => {
    expect(displayFieldValue("boolean", true)).toEqual({
      kind: "text",
      text: "Yes",
    });
    expect(displayFieldValue("boolean", false)).toEqual({
      kind: "text",
      text: "No",
    });
  });

  it("shows enums as a chip", () => {
    expect(displayFieldValue("enum", "issued")).toEqual({
      kind: "chip",
      text: "issued",
    });
  });

  it("formats a date in the viewer's locale", () => {
    const shown = displayFieldValue("date", "2026-03-01");
    expect(shown).toEqual({
      kind: "text",
      text: new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
        new Date(2026, 2, 1)
      ),
    });
  });

  it("keeps a value that no longer matches its type visible as text", () => {
    expect(displayFieldValue("number", "lots")).toEqual({
      kind: "text",
      text: "lots",
    });
    expect(displayFieldValue("date", "someday")).toEqual({
      kind: "text",
      text: "someday",
    });
  });
});

describe("coerceFieldDraft", () => {
  const num = { type: "number" as const, options: [] };
  const choice = { type: "enum" as const, options: ["pending", "issued"] };

  it("treats empty as clearing the value", () => {
    expect(coerceFieldDraft(num, "")).toEqual({ ok: true, value: null });
    expect(coerceFieldDraft(num, "   ")).toEqual({ ok: true, value: null });
    expect(coerceFieldDraft({ type: "boolean", options: [] }, null)).toEqual({
      ok: true,
      value: null,
    });
  });

  it("parses numbers and refuses non-numbers", () => {
    expect(coerceFieldDraft(num, "42")).toEqual({ ok: true, value: 42 });
    expect(coerceFieldDraft(num, "-1.5")).toEqual({ ok: true, value: -1.5 });
    expect(coerceFieldDraft(num, "abc").ok).toBe(false);
    expect(coerceFieldDraft(num, "Infinity").ok).toBe(false);
  });

  it("never stores -0", () => {
    const r = coerceFieldDraft(num, "-0");
    expect(r.ok && Object.is(r.value, 0)).toBe(true);
  });

  it("accepts booleans only for boolean fields", () => {
    expect(coerceFieldDraft({ type: "boolean", options: [] }, true)).toEqual({
      ok: true,
      value: true,
    });
    expect(coerceFieldDraft({ type: "text", options: [] }, true).ok).toBe(
      false
    );
  });

  it("requires an enum value to be one of the options", () => {
    expect(coerceFieldDraft(choice, "issued")).toEqual({
      ok: true,
      value: "issued",
    });
    expect(coerceFieldDraft(choice, "lost").ok).toBe(false);
  });

  it("requires a real YYYY-MM-DD date", () => {
    const date = { type: "date" as const, options: [] };
    expect(coerceFieldDraft(date, "2026-12-01")).toEqual({
      ok: true,
      value: "2026-12-01",
    });
    expect(coerceFieldDraft(date, "12/01/2026").ok).toBe(false);
  });

  it("trims text", () => {
    expect(coerceFieldDraft({ type: "text", options: [] }, "  web  ")).toEqual({
      ok: true,
      value: "web",
    });
  });
});

describe("draftFromValue", () => {
  it("starts inputs from stored values", () => {
    expect(draftFromValue("number", 12)).toBe("12");
    expect(draftFromValue("number", null)).toBe("");
    expect(draftFromValue("boolean", null)).toBeNull();
    expect(draftFromValue("boolean", false)).toBe(false);
    expect(draftFromValue("date", "2026-03-01T00:00:00.000Z")).toMatch(
      /^\d{4}-\d{2}-\d{2}$/
    );
  });

  it("round-trips through coerce without a change", () => {
    const def = { type: "number" as const, options: [] };
    const r = coerceFieldDraft(def, draftFromValue("number", 7));
    expect(r.ok && sameFieldValue(r.value, 7)).toBe(true);
  });
});

describe("readFieldValues", () => {
  it("keeps only scalar values from an untrusted object", () => {
    expect(
      readFieldValues({
        points: 3,
        ok: true,
        src: "web",
        gone: null,
        bad: {},
        list: [],
      })
    ).toEqual({ points: 3, ok: true, src: "web", gone: null });
  });

  it("returns an empty map for anything else", () => {
    expect(readFieldValues(undefined)).toEqual({});
    expect(readFieldValues([1, 2])).toEqual({});
  });
});
