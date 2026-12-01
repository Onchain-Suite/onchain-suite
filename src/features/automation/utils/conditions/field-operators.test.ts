import { describe, expect, it } from "vitest";

import {
  coerceFieldOp,
  fieldValueInput,
  isValuelessFieldOp,
  operatorsForFieldType,
} from "./field-operators";

describe("operatorsForFieldType", () => {
  it("offers comparisons for numbers and nothing date- or boolean-shaped", () => {
    expect(operatorsForFieldType("number")).toEqual([
      "eq",
      "neq",
      "gt",
      "gte",
      "lt",
      "lte",
    ]);
  });

  it("offers only true/false for booleans", () => {
    expect(operatorsForFieldType("boolean")).toEqual(["is_true", "is_false"]);
  });

  it("offers is and is-one-of for enums", () => {
    expect(operatorsForFieldType("enum")).toEqual(["eq", "in"]);
  });

  it("offers before/after for dates", () => {
    expect(operatorsForFieldType("date")).toEqual(["before", "after"]);
  });

  it("treats an undefined field as text", () => {
    expect(operatorsForFieldType(undefined)).toEqual(
      operatorsForFieldType("text")
    );
    expect(operatorsForFieldType("text")).not.toContain("gt");
  });
});

describe("coerceFieldOp", () => {
  it("keeps an operator the type allows and replaces one it does not", () => {
    expect(coerceFieldOp("in", "enum")).toBe("in");
    expect(coerceFieldOp("gt", "boolean")).toBe("is_true");
    expect(coerceFieldOp("contains", "date")).toBe("before");
  });
});

describe("fieldValueInput", () => {
  it("picks the control from the type and operator", () => {
    expect(fieldValueInput("boolean", "is_true")).toBe("none");
    expect(fieldValueInput("text", "exists")).toBe("none");
    expect(fieldValueInput("enum", "eq")).toBe("option");
    expect(fieldValueInput("enum", "in")).toBe("options");
    expect(fieldValueInput("text", "in")).toBe("list");
    expect(fieldValueInput("date", "after")).toBe("date");
    expect(fieldValueInput("number", "eq")).toBe("number");
    expect(fieldValueInput(undefined, "gte")).toBe("number");
    expect(fieldValueInput("text", "contains")).toBe("text");
  });

  it("knows which operators carry no value", () => {
    expect(
      ["exists", "not_exists", "is_true", "is_false"].every((op) =>
        isValuelessFieldOp(op as Parameters<typeof isValuelessFieldOp>[0])
      )
    ).toBe(true);
    expect(isValuelessFieldOp("eq")).toBe(false);
  });
});
