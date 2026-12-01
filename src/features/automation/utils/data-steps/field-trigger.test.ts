import { describe, expect, it } from "vitest";

import {
  fieldTriggerChoices,
  fieldTriggerSetupIssue,
  fieldTriggerSummary,
  parseTriggerNumber,
  readFieldTriggerChoice,
  writeFieldTriggerChoice,
} from "./field-trigger";

const ids = (type: Parameters<typeof fieldTriggerChoices>[0]) =>
  fieldTriggerChoices(type).map((c) => c.id);

describe("field trigger choices", () => {
  it("offers the changes that fit the field's type", () => {
    expect(ids("number")).toEqual([
      "crossed_above",
      "crossed_below",
      "increased",
      "decreased",
      "became_set",
      "became_unset",
      "changed",
    ]);
    expect(ids("enum")).toEqual([
      "became",
      "became_not",
      "in",
      "became_set",
      "became_unset",
      "changed",
    ]);
    expect(ids("boolean")).toEqual([
      "became_true",
      "became_false",
      "became_set",
      "became_unset",
      "changed",
    ]);
    expect(ids("date")).toEqual(["became_set", "became_unset", "changed"]);
  });

  it("treats a field with no definition as text", () => {
    expect(ids(undefined)).toEqual(ids("text"));
  });
});

describe("reading and writing a choice", () => {
  it("reads becomes true / false from the stored value", () => {
    expect(
      readFieldTriggerChoice({ op: "became", value: true }, "boolean")?.id
    ).toBe("became_true");
    expect(
      readFieldTriggerChoice({ op: "became", value: "false" }, "boolean")?.id
    ).toBe("became_false");
    expect(readFieldTriggerChoice({ op: "became" }, "boolean")).toBeNull();
  });

  it("reads nothing for an op the type does not offer", () => {
    expect(readFieldTriggerChoice({ op: "crossed_above" }, "enum")).toBeNull();
    expect(readFieldTriggerChoice({ op: "nope" }, "number")).toBeNull();
  });

  it("saves the fixed value of a boolean choice", () => {
    expect(writeFieldTriggerChoice({}, "boolean", "became_false")).toEqual({
      op: "became",
      value: false,
    });
  });

  it("keeps a threshold across choices that take one, drops it otherwise", () => {
    const current = { op: "crossed_above", value: 1000 };
    expect(writeFieldTriggerChoice(current, "number", "crossed_below")).toEqual(
      { op: "crossed_below", value: 1000 }
    );
    expect(writeFieldTriggerChoice(current, "number", "increased")).toEqual({
      op: "increased",
      value: undefined,
    });
  });

  it("refuses a choice the type does not have", () => {
    expect(writeFieldTriggerChoice({}, "date", "crossed_above")).toBeNull();
  });
});

describe("parseTriggerNumber", () => {
  it("types a number, keeps text for the backend to name", () => {
    expect(parseTriggerNumber(" 1000 ")).toBe(1000);
    expect(parseTriggerNumber("1e3")).toBe(1000);
    expect(parseTriggerNumber("abc")).toBe("abc");
    expect(parseTriggerNumber("  ")).toBeUndefined();
  });
});

describe("fieldTriggerSummary", () => {
  it("says what fires it, with the number formatted", () => {
    expect(
      fieldTriggerSummary({ key: "points", op: "crossed_above", value: 1000 })
    ).toBe("When points crosses above 1,000");
    expect(
      fieldTriggerSummary(
        { key: "tier", op: "in", value: ["gold", "platinum"] },
        "Tier"
      )
    ).toBe("When Tier is set to one of gold, platinum");
    expect(fieldTriggerSummary({ key: "vip", op: "became", value: true })).toBe(
      "When vip becomes true"
    );
    expect(
      fieldTriggerSummary({ key: "email_verified_at", op: "became_set" })
    ).toBe("When email_verified_at gets a value");
  });

  it("is empty until a field is picked", () => {
    expect(fieldTriggerSummary({ op: "changed" })).toBe("");
  });
});

describe("fieldTriggerSetupIssue", () => {
  it("uses the backend's codes", () => {
    expect(fieldTriggerSetupIssue({})?.code).toBe("FIELD_TRIGGER_KEY_MISSING");
    expect(fieldTriggerSetupIssue({ key: "points", op: "x" })?.code).toBe(
      "FIELD_TRIGGER_OP_UNKNOWN"
    );
    expect(
      fieldTriggerSetupIssue({ key: "points", op: "crossed_above" })?.code
    ).toBe("FIELD_TRIGGER_VALUE_MISSING");
    expect(
      fieldTriggerSetupIssue({ key: "tier", op: "in", value: [] })?.code
    ).toBe("FIELD_TRIGGER_VALUE_MISSING");
  });

  it("passes a complete trigger, and ops that take no value", () => {
    expect(
      fieldTriggerSetupIssue({ key: "points", op: "crossed_above", value: 0 })
    ).toBeNull();
    expect(fieldTriggerSetupIssue({ key: "points", op: "changed" })).toBeNull();
  });
});
