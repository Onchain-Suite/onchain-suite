import { describe, expect, it } from "vitest";

import { readDisplaySettings, readFormMeta } from "../forms.service";
import {
  appendField,
  buildFormInput,
  fieldStepOf,
  moveFieldWithinStep,
  normalizeNamed,
  stepFieldsFor,
  uniqueKey,
} from "./form-builder-fields";

describe("uniqueKey", () => {
  it("suffixes until free", () => {
    expect(uniqueKey("text", new Set())).toBe("text");
    expect(uniqueKey("text", new Set(["text", "text_1"]))).toBe("text_2");
  });
});

describe("fieldStepOf", () => {
  it("defaults to 1, rounds, and sends consent last", () => {
    expect(fieldStepOf({ key: "a" })).toBe(1);
    expect(fieldStepOf({ key: "a", step: 2.4 })).toBe(2);
    expect(fieldStepOf({ key: "a", step: 0 })).toBe(1);
    expect(fieldStepOf({ key: "c", type: "consent", step: 1 })).toBe(
      Number.MAX_SAFE_INTEGER
    );
  });
});

describe("appendField", () => {
  it("adds with a unique key, required defaults and the step", () => {
    const next = appendField(
      [{ key: "text", type: "text" }],
      "text",
      "Your answer",
      2,
      "identity"
    );
    expect(next?.[1]).toEqual({
      key: "text_1",
      label: "Your answer",
      type: "text",
      required: false,
      step: 2,
    });
  });

  it("blocks identity-only fields on lead forms", () => {
    expect(appendField([], "wallet", "Wallet", 1, "lead")).toBeNull();
  });

  it("blocks a second wallet or consent", () => {
    const fields = [{ key: "wallet", type: "wallet" as const }];
    expect(appendField(fields, "wallet", "Wallet", 1, "identity")).toBeNull();
    const consent = [{ key: "consent", type: "consent" as const }];
    expect(appendField(consent, "consent", "OK", 1, "identity")).toBeNull();
  });

  it("gives consent no step and marks it required", () => {
    const next = appendField([], "consent", "OK", 3, "identity");
    expect(next?.[0]).toEqual({
      key: "consent",
      label: "OK",
      type: "consent",
      required: true,
    });
  });
});

describe("moveFieldWithinStep", () => {
  const fields = [
    { key: "a", step: 1 },
    { key: "b", step: 2 },
    { key: "c", step: 1 },
  ];
  it("skips fields on other steps", () => {
    expect(moveFieldWithinStep(fields, "a", 1).map((f) => f.key)).toEqual([
      "c",
      "b",
      "a",
    ]);
  });
  it("returns the same array at the edge or for an unknown key", () => {
    expect(moveFieldWithinStep(fields, "a", -1)).toBe(fields);
    expect(moveFieldWithinStep(fields, "zz", 1)).toBe(fields);
  });
});

describe("stepFieldsFor", () => {
  const fields = [
    { key: "a", step: 1 },
    { key: "b", step: 2 },
    { key: "c", type: "consent" as const },
  ];
  it("shows consent only on the last step", () => {
    expect(stepFieldsFor(fields, 1, 2).map((f) => f.key)).toEqual(["a"]);
    expect(stepFieldsFor(fields, 2, 2).map((f) => f.key)).toEqual(["b", "c"]);
  });
});

describe("normalizeNamed", () => {
  it("reads arrays, items and data, and title as a name fallback", () => {
    expect(normalizeNamed([{ id: "1", name: "A" }])).toEqual([
      { id: "1", name: "A" },
    ]);
    expect(normalizeNamed({ items: [{ id: "2", title: "B" }] })).toEqual([
      { id: "2", name: "B" },
    ]);
    expect(
      normalizeNamed({ data: [{ id: "3", name: "C" }, { id: 4 }] })
    ).toEqual([{ id: "3", name: "C" }]);
    expect(normalizeNamed(null)).toEqual([]);
  });
});

describe("buildFormInput", () => {
  it("trims, defaults and drops blank-key fields", () => {
    const input = buildFormInput({
      name: "  ",
      tag: " ",
      status: "draft",
      origins: "https://a.xyz, ,https://b.xyz",
      listId: "",
      fields: [{ key: "a" }, { key: "  " }],
      display: readDisplaySettings(undefined),
      meta: readFormMeta(undefined),
      totalSteps: 2,
      baseSettings: { keep: 1 },
    });
    expect(input.name).toBe("Untitled form");
    expect(input.tag).toBeNull();
    expect(input.listId).toBeNull();
    expect(input.fields).toEqual([{ key: "a" }]);
    expect(input.allowedOrigins).toEqual(["https://a.xyz", "https://b.xyz"]);
    expect(input.settings.keep).toBe(1);
  });
});
