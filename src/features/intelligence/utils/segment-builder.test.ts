import { describe, expect, it } from "vitest";

import {
  describeRule,
  extractSegments,
  extractSegmentsPage,
  FIELDS,
  fromCanonicalRules,
  newRule,
  operatorsForField,
  toCanonicalRules,
} from "./segment-builder";

describe("segment builder fields", () => {
  it("labels each field with the unit the backend compares in", () => {
    const label = (v: string) => FIELDS.find((f) => f.value === v)?.label;
    expect(label("portfolio_value_usd")).toBe("Portfolio value (USD)");
    expect(label("transaction_count_90d")).toBe("Transactions (last 90 days)");
    expect(label("token_count")).toBe("Tokens held (count)");
  });

  it("offers is known / is unknown on every field", () => {
    for (const f of FIELDS) {
      const ops = operatorsForField(f.value).map((o) => o.value);
      expect(ops).toContain("is_known");
      expect(ops).toContain("is_unknown");
    }
    expect(operatorsForField("last_active_at")[0].value).toBe("within_days");
  });
});

describe("toCanonicalRules", () => {
  it("emits the canonical tree the backend stores", () => {
    const res = toCanonicalRules("AND", [
      newRule("portfolio_value_usd", "gte", "1,000"),
      newRule("last_active_at", "within_days", "7 days"),
      newRule("token_count", "is_unknown", ""),
    ]);
    expect(res).toEqual({
      ok: true,
      rules: {
        all: [
          {
            kind: "metric",
            metric: "portfolio_value_usd",
            op: "gte",
            value: 1000,
          },
          {
            kind: "metric",
            metric: "last_active_at",
            op: "within_days",
            value: 7,
          },
          { kind: "metric", metric: "token_count", op: "is_unknown" },
        ],
      },
    });
    expect(toCanonicalRules("OR", [newRule("email_opens", "gt", "0")])).toEqual(
      {
        ok: true,
        rules: {
          any: [{ kind: "metric", metric: "email_opens", op: "gt", value: 0 }],
        },
      }
    );
  });

  // Dropping an incomplete row from an "all" group would widen the segment.
  it("names an incomplete rule instead of skipping it", () => {
    expect(
      toCanonicalRules("AND", [
        newRule("portfolio_value_usd", "gt", "10"),
        newRule("transaction_count_90d", "lt", ""),
      ])
    ).toEqual({ ok: false, error: "Rule 2 needs a number" });
    expect(toCanonicalRules("AND", [])).toEqual({
      ok: false,
      error: "Add at least one rule",
    });
  });

  it("rejects operators the field does not take, negatives and bad day counts", () => {
    const one = (field: string, op: string, value: string) =>
      toCanonicalRules("AND", [newRule(field, op, value)]).ok;
    expect(one("portfolio_value_usd", "within_days", "7")).toBe(false);
    expect(one("token_count", "gt", "-1")).toBe(false);
    expect(one("last_active_at", "within_days", "0")).toBe(false);
    expect(one("last_active_at", "within_days", "4000")).toBe(false);
  });
});

describe("fromCanonicalRules", () => {
  it("round-trips the builder's own output", () => {
    const built = toCanonicalRules("OR", [
      newRule("portfolio_value_usd", "lt", "10"),
      newRule("inapp_opens", "is_known", ""),
    ]);
    if (!built.ok) throw new Error(built.error);
    const back = fromCanonicalRules(built.rules);
    expect(back?.match).toBe("OR");
    expect(
      back?.rows.map(({ field, operator, value }) => [field, operator, value])
    ).toEqual([
      ["portfolio_value_usd", "lt", "10"],
      ["inapp_opens", "is_known", ""],
    ]);
  });

  it("refuses trees the builder cannot show in full", () => {
    expect(fromCanonicalRules(null)).toBeNull();
    expect(
      fromCanonicalRules({
        all: [
          { kind: "metric", metric: "token_count", op: "gt", value: 1 },
          { kind: "field", key: "points", op: "gt", value: 5 },
        ],
      })
    ).toBeNull();
    expect(
      fromCanonicalRules({
        all: [
          {
            any: [
              { kind: "metric", metric: "token_count", op: "gt", value: 1 },
            ],
          },
        ],
      })
    ).toBeNull();
  });
});

describe("describeRule", () => {
  it("reads as a sentence", () => {
    expect(
      describeRule({
        kind: "metric",
        metric: "portfolio_value_usd",
        op: "gte",
        value: 1000,
      })
    ).toBe("Portfolio value (USD) is at least 1000");
    expect(
      describeRule({ kind: "metric", metric: "token_count", op: "is_unknown" })
    ).toBe("Tokens held (count) is unknown");
  });
});

describe("saved segments", () => {
  it("reads reach, rule problems and paging from the list envelope", () => {
    const res = {
      success: true,
      data: [
        {
          id: "s1",
          name: "Whales",
          size: null,
          reachable: { email: 12, push: 3 },
          rulesProblem: null,
        },
        {
          id: "s2",
          name: "Gas",
          size: null,
          reachable: null,
          rulesProblem: "Rule 1 is not supported",
        },
      ],
      meta: { totalItems: 120, hasNextPage: true },
    };
    const segments = extractSegments(res);
    expect(segments[0].reachable).toEqual({ email: 12, push: 3 });
    expect(segments[1].rulesProblem).toBe("Rule 1 is not supported");
    expect(extractSegmentsPage(res)).toEqual({
      totalItems: 120,
      hasNextPage: true,
    });
    expect(extractSegmentsPage([])).toBeNull();
  });
});
