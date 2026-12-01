import { describe, expect, it } from "vitest";

import {
  type ConditionDraft,
  conditionToDraft,
  countDraftLeaves,
  draftToCondition,
  emptyEventLeaf,
  emptyFieldLeaf,
  emptyWhere,
  type FieldTypeOf,
  nextDraftId,
} from "./condition-draft";
import type { ConditionNode } from "@/features/automation/contracts/conditions";
import type { ContactFieldType } from "@/features/automation/contracts/contact-fields";

const TYPES: Record<string, ContactFieldType> = {
  tier: "enum",
  points: "number",
  vip: "boolean",
  joined_at: "date",
  city: "text",
};
const typeOf: FieldTypeOf = (key) => TYPES[key];

const roundTrip = (node: ConditionNode | null) =>
  draftToCondition(conditionToDraft(node), typeOf).node;

describe("draftToCondition", () => {
  it("is null for an empty draft", () => {
    expect(draftToCondition({ mode: "all", rows: [] }, typeOf)).toEqual({
      node: null,
      rowPaths: new Map(),
    });
  });

  it("sends a single rule bare, with no one-item group around it", () => {
    const leaf = { ...emptyEventLeaf("Stamp_Earned "), id: "a" };
    const { node, rowPaths } = draftToCondition(
      { mode: "all", rows: [leaf] },
      typeOf
    );
    expect(node).toEqual({
      kind: "event",
      event: "Stamp_Earned",
      op: "happened",
      since: "entry",
    });
    expect(rowPaths.get("a")).toBe("");
  });

  it("groups several rules and records where each row landed", () => {
    const a = { ...emptyFieldLeaf("points", "gte"), id: "a", value: "1200" };
    const b = { ...emptyFieldLeaf("vip", "is_true"), id: "b", value: "stale" };
    const g = {
      id: "g",
      kind: "group" as const,
      mode: "any" as const,
      children: [
        { ...emptyFieldLeaf("tier", "in"), id: "c", values: ["gold"] },
      ],
    };
    const draft: ConditionDraft = { mode: "all", rows: [a, b, g] };
    const { node, rowPaths } = draftToCondition(draft, typeOf);
    expect(node).toEqual({
      all: [
        { kind: "field", key: "points", op: "gte", value: 1200 },
        // A valueless operator never carries a value, whatever was typed before.
        { kind: "field", key: "vip", op: "is_true" },
        { any: [{ kind: "field", key: "tier", op: "in", value: ["gold"] }] },
      ],
    });
    expect(Object.fromEntries(rowPaths)).toEqual({
      a: "all[0]",
      b: "all[1]",
      g: "all[2]",
      c: "all[2].any[0]",
    });
  });

  it("drops an empty sub-group, which the backend would reject", () => {
    const a = { ...emptyEventLeaf("x"), id: "a" };
    const empty = {
      id: "g",
      kind: "group" as const,
      mode: "any" as const,
      children: [],
    };
    const { node, rowPaths } = draftToCondition(
      { mode: "any", rows: [empty, a] },
      typeOf
    );
    expect(node).toEqual({
      kind: "event",
      event: "x",
      op: "happened",
      since: "entry",
    });
    expect(rowPaths.has("g")).toBe(false);
  });

  it("types values by the field and the operator", () => {
    const leaf = (
      key: string,
      op: Parameters<typeof emptyFieldLeaf>[1],
      value: string
    ) =>
      draftToCondition(
        { mode: "all", rows: [{ ...emptyFieldLeaf(key, op), value }] },
        typeOf
      ).node;
    expect(leaf("points", "eq", " 42 ")).toEqual({
      kind: "field",
      key: "points",
      op: "eq",
      value: 42,
    });
    expect(leaf("city", "eq", " Lagos ")).toEqual({
      kind: "field",
      key: "city",
      op: "eq",
      value: "Lagos",
    });
    expect(leaf("city", "in", "Lagos, Accra,")).toEqual({
      kind: "field",
      key: "city",
      op: "in",
      value: ["Lagos", "Accra"],
    });
    expect(leaf("joined_at", "before", "2026-01-31")).toEqual({
      kind: "field",
      key: "joined_at",
      op: "before",
      value: "2026-01-31",
    });
    // Unreadable numbers go out as typed so the backend names the row.
    expect(leaf("points", "gt", "12abc")).toEqual({
      kind: "field",
      key: "points",
      op: "gt",
      value: "12abc",
    });
    // Nothing typed means no value, not an empty string.
    expect(leaf("city", "contains", "  ")).toEqual({
      kind: "field",
      key: "city",
      op: "contains",
    });
  });

  it("maps since and the payload filters of an event rule", () => {
    const leaf = {
      ...emptyEventLeaf("purchase"),
      op: "not_happened" as const,
      since: "days" as const,
      sinceDays: "14",
      where: [
        { ...emptyWhere(), path: "amount", op: "gte" as const, value: "100" },
        { ...emptyWhere(), path: "sku", op: "in" as const, value: "a, b" },
        { ...emptyWhere(), path: "coupon", op: "exists" as const, value: "x" },
        emptyWhere(),
      ],
    };
    expect(
      draftToCondition({ mode: "all", rows: [leaf] }, typeOf).node
    ).toEqual({
      kind: "event",
      event: "purchase",
      op: "not_happened",
      since: { days: 14 },
      where: [
        { path: "amount", op: "gte", value: 100 },
        { path: "sku", op: "in", value: ["a", "b"] },
        { path: "coupon", op: "exists" },
      ],
    });
  });

  it("sends an unreadable day count as 0 so the backend flags it", () => {
    const leaf = {
      ...emptyEventLeaf("x"),
      since: "days" as const,
      sinceDays: "",
    };
    expect(
      draftToCondition({ mode: "all", rows: [leaf] }, typeOf).node
    ).toMatchObject({
      since: { days: 0 },
    });
  });
});

describe("conditionToDraft", () => {
  it("round-trips every shape the backend stores", () => {
    const nodes: ConditionNode[] = [
      { kind: "event", event: "stamp_earned", op: "happened", since: "entry" },
      {
        kind: "event",
        event: "purchase",
        op: "happened",
        since: { days: 30 },
        where: [{ path: "amount", op: "gt", value: 5 }],
      },
      {
        any: [
          { kind: "field", key: "tier", op: "in", value: ["gold", "silver"] },
          { all: [{ kind: "field", key: "points", op: "lt", value: 10 }] },
        ],
      },
    ];
    for (const node of nodes) expect(roundTrip(node)).toEqual(node);
  });

  it("starts empty for no condition", () => {
    expect(conditionToDraft(null)).toEqual({ mode: "all", rows: [] });
  });

  it("flattens a third group level instead of losing its rules", () => {
    const deep: ConditionNode = {
      all: [
        {
          any: [
            {
              all: [
                { kind: "event", event: "a", op: "happened", since: "entry" },
              ],
            },
          ],
        },
      ],
    };
    expect(roundTrip(deep)).toEqual({
      all: [
        {
          any: [{ kind: "event", event: "a", op: "happened", since: "entry" }],
        },
      ],
    });
  });
});

describe("countDraftLeaves", () => {
  it("counts rules inside sub-groups", () => {
    const draft: ConditionDraft = {
      mode: "all",
      rows: [
        emptyEventLeaf(),
        {
          id: nextDraftId(),
          kind: "group",
          mode: "any",
          children: [emptyFieldLeaf(), emptyFieldLeaf()],
        },
      ],
    };
    expect(countDraftLeaves(draft)).toBe(3);
  });
});
