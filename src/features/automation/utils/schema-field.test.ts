import { describe, expect, it } from "vitest";

import type { BuilderSchemaField } from "./builder-schema";
import {
  coerceSchemaInput,
  isInvalidJson,
  jsonFieldText,
  parseJsonInput,
  schemaFieldKind,
  schemaFieldLabel,
  schemaInputType,
  schemaInputValue,
} from "./schema-field";

const f = (over: Partial<BuilderSchemaField>): BuilderSchemaField =>
  ({
    key: "k",
    label: "Label",
    type: "string",
    options: [],
    ...over,
  }) as BuilderSchemaField;

describe("schemaFieldKind", () => {
  it("lets options win over the declared type", () => {
    expect(
      schemaFieldKind(
        f({ type: "boolean", options: [{ value: "a", label: "A" }] })
      )
    ).toBe("select");
  });
  it("maps declared types", () => {
    expect(schemaFieldKind(f({ type: "enum" }))).toBe("select");
    expect(schemaFieldKind(f({ type: "toggle" }))).toBe("toggle");
    expect(schemaFieldKind(f({ type: "array" }))).toBe("json");
    expect(schemaFieldKind(f({ type: "long_text" }))).toBe("multiline");
    expect(schemaFieldKind(f({ type: "weird" }))).toBe("input");
  });
});

describe("labels and inputs", () => {
  it("stars required fields", () => {
    expect(schemaFieldLabel(f({ required: true }))).toBe("Label *");
    expect(schemaFieldLabel(f({}))).toBe("Label");
  });
  it("picks the input type", () => {
    expect(schemaInputType(f({ type: "integer" }))).toBe("number");
    expect(schemaInputType(f({ type: "date" }))).toBe("date");
    expect(schemaInputType(f({}))).toBe("text");
  });
  it("coerces numbers but keeps a blank as blank and 0 as 0", () => {
    expect(coerceSchemaInput(f({ type: "number" }), "")).toBe("");
    expect(coerceSchemaInput(f({ type: "number" }), "0")).toBe(0);
    expect(coerceSchemaInput(f({ type: "number" }), "2.5")).toBe(2.5);
    expect(coerceSchemaInput(f({}), "007")).toBe("007");
  });
  it("shows unknown as empty and a real 0 as 0", () => {
    expect(schemaInputValue(undefined)).toBe("");
    expect(schemaInputValue(null)).toBe("");
    expect(schemaInputValue(0)).toBe("0");
    expect(schemaInputValue(false)).toBe("false");
  });
});

describe("JSON fields", () => {
  it("shows the draft over the stored value, and nothing for undefined", () => {
    expect(jsonFieldText("{", { a: 1 })).toBe("{");
    expect(jsonFieldText(null, undefined)).toBe("");
    expect(jsonFieldText(null, { a: 1 })).toBe('{\n  "a": 1\n}');
    expect(jsonFieldText("", { a: 1 })).toBe("");
  });
  it("flags only non-blank text that does not parse", () => {
    expect(isInvalidJson("")).toBe(false);
    expect(isInvalidJson("   ")).toBe(false);
    expect(isInvalidJson("{")).toBe(true);
    expect(isInvalidJson("[1]")).toBe(false);
  });
  it("clears blank text to an empty array or object by type", () => {
    expect(parseJsonInput(" ", "array")).toEqual({ apply: true, value: [] });
    expect(parseJsonInput("", "object")).toEqual({ apply: true, value: {} });
  });
  it("applies valid JSON and waits on a half-written one", () => {
    expect(parseJsonInput('{"a":0}', "object")).toEqual({
      apply: true,
      value: { a: 0 },
    });
    expect(parseJsonInput("{", "object")).toEqual({ apply: false });
  });
});
