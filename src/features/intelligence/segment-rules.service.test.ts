import { describe, expect, it } from "vitest";

import {
  normalizeExplanation,
  normalizeSegmentPreview,
} from "./segment-rules.service";

describe("normalizeSegmentPreview", () => {
  it("reads the canonical preview response", () => {
    const res = normalizeSegmentPreview({
      count: 1840,
      reachable: { email: 1702, push: 655 },
      sampleWallets: ["0xabc", "0xdef", 7],
      explanation: {
        combine: "all",
        rulesProblem: null,
        rules: [
          {
            index: 0,
            path: "all[0]",
            rule: {
              kind: "metric",
              metric: "portfolio_value_usd",
              op: "gte",
              value: 1000,
            },
            matched: 2210,
            unknown: 5120,
          },
        ],
      },
    });
    expect(res.matchCount).toBe(1840);
    expect(res.reachable).toEqual({ email: 1702, push: 655 });
    expect(res.sampleWallets).toEqual([
      { address: "0xabc", ens: null },
      { address: "0xdef", ens: null },
    ]);
    expect(res.explanation?.rules[0]).toMatchObject({
      matched: 2210,
      unknown: 5120,
    });
  });

  // Unknown is not zero: a missing count stays null, never 0.
  it("keeps missing numbers unknown", () => {
    const res = normalizeSegmentPreview({});
    expect(res.matchCount).toBeNull();
    expect(res.reachable).toBeNull();
    expect(res.explanation).toBeNull();
    expect(
      normalizeExplanation({
        combine: "any",
        rules: [
          {
            index: 0,
            path: "any[0]",
            rule: { kind: "event", name: "x" },
            matched: 4,
            unknown: null,
          },
          { index: 1, path: "any[1]", rule: { kind: "metric" } },
        ],
      })?.rules
    ).toEqual([
      {
        index: 0,
        path: "any[0]",
        rule: { kind: "event", name: "x" },
        matched: 4,
        unknown: null,
      },
    ]);
  });
});
