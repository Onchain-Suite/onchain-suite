import { describe, expect, it } from "vitest";

import { freshExitRule, reconcileRuleKeys } from "./exit-rules";
import type { ConditionCatalog } from "@/automation/types/condition-catalog";

const catalog = (fields: ConditionCatalog["fields"]): ConditionCatalog => ({
  events: [],
  fields,
});

describe("freshExitRule", () => {
  it("starts a field rule when contact fields exist", () => {
    expect(
      freshExitRule(
        catalog([{ key: "plan", label: "Plan", type: "text", options: [] }])
      )
    ).toEqual({ kind: "field", key: "", op: "eq" });
  });

  it.each([null, []])("starts an event rule when fields are %j", (fields) => {
    expect(freshExitRule(catalog(fields as never))).toEqual({
      kind: "event",
      event: "",
      op: "happened",
      since: "entry",
    });
  });
});

describe("reconcileRuleKeys", () => {
  let n = 0;
  const make = () => `new${++n}`;

  it("returns the same array when the count matches", () => {
    const keys = ["a", "b"];
    expect(reconcileRuleKeys(keys, 2, make)).toBe(keys);
  });

  it("adds keys for new rules and keeps the existing ones", () => {
    expect(reconcileRuleKeys(["a"], 3, make)).toEqual(["a", "new1", "new2"]);
  });

  it("drops keys when rules go away", () => {
    expect(reconcileRuleKeys(["a", "b", "c"], 1, make)).toEqual(["a"]);
  });

  it("handles zero rules and zero keys", () => {
    expect(reconcileRuleKeys([], 0, make)).toEqual([]);
    expect(reconcileRuleKeys(["a"], 0, make)).toEqual([]);
  });
});
