import { describe, expect, it } from "vitest";

import {
  describeRecommendation,
  describeWinnerMetric,
  readSplitReports,
  splitTitles,
  winnerMetricChoice,
  winnerMetricOptions,
  winnerMetricPatch,
} from "./split-report";

const variant = (over: Record<string, unknown>) => ({
  variant: "A",
  isControl: false,
  inGraph: true,
  entries: 500,
  clicks: 80,
  clickRate: 16,
  goalConversions: 100,
  conversionRate: 20,
  ...over,
});

const report = (over: Record<string, unknown> = {}, rec = {}) =>
  readSplitReports([
    {
      nodeId: "split-1",
      winnerMetric: "goal_conversions",
      winnerMetricSource: "default",
      variants: [variant({}), variant({ variant: "B", goalConversions: 60 })],
      recommendation: {
        metric: "goal_conversions",
        status: "winner",
        winner: "B",
        z: 4.43,
        reason: '"B" beats "A".',
        rule: { minEntriesPerVariant: 100, minSuccesses: 10, confidence: 0.95 },
        ...rec,
      },
      ...over,
    },
  ])[0];

describe("readSplitReports", () => {
  it("reads the wire shape", () => {
    const r = report();
    expect(r.winnerMetric).toBe("goal_conversions");
    expect(r.winnerMetricSource).toBe("default");
    expect(r.variants).toHaveLength(2);
    expect(r.recommendation).toMatchObject({
      status: "winner",
      winner: "B",
      z: 4.43,
    });
  });

  it("is empty for an older backend and skips junk", () => {
    expect(readSplitReports(undefined)).toEqual([]);
    expect(readSplitReports([null, { variants: [] }, "x"])).toEqual([]);
  });

  it("only greys out a variant the backend says left the graph", () => {
    const r = report({
      variants: [variant({ inGraph: false }), { variant: "B" }, { entries: 3 }],
    });
    expect(r.variants.map((v) => [v.variant, v.inGraph])).toEqual([
      ["A", false],
      ["B", true],
    ]);
  });

  it("drops a winner that is not a winner, and falls back on the rule", () => {
    const r = report({}, { status: "no_clear_winner", winner: "B", rule: {} });
    expect(r.recommendation.winner).toBeNull();
    expect(r.recommendation.rule).toEqual({
      minEntriesPerVariant: 100,
      minSuccesses: 10,
      confidence: 0.95,
    });
    expect(report({}, { status: "bogus" }).recommendation.status).toBe(
      "not_applicable"
    );
  });
});

describe("describeRecommendation", () => {
  it("says each status in plain words", () => {
    expect(describeRecommendation(report())).toBe(
      "B is winning on goal conversions (95% confidence)"
    );
    expect(
      describeRecommendation(report({}, { status: "no_clear_winner" }))
    ).toBe("No clear winner yet");
    expect(
      describeRecommendation(report({}, { status: "not_applicable" }))
    ).toBe("Nothing to compare yet: a winner needs at least two versions");
  });

  it("names the shortfall when there is not enough data", () => {
    const short = report(
      { variants: [variant({ entries: 40 }), variant({ variant: "B" })] },
      { status: "insufficient_data", winner: null }
    );
    expect(describeRecommendation(short)).toBe(
      "Not enough data yet: needs 100 contacts per version"
    );
    const fewWins = report({}, { status: "insufficient_data", winner: null });
    expect(describeRecommendation(fewWins)).toBe(
      "Not enough data yet: the leading version needs at least 10 goal conversions"
    );
  });

  it("ignores a small holdout when clicks decide", () => {
    const r = report(
      {
        winnerMetric: "clicks",
        variants: [
          variant({}),
          variant({ variant: "B" }),
          variant({ variant: "holdout", isControl: true, entries: 20 }),
        ],
      },
      { metric: "clicks", status: "insufficient_data", winner: null }
    );
    expect(describeRecommendation(r)).toBe(
      "Not enough data yet: the leading version needs at least 10 clicks"
    );
  });
});

describe("describeWinnerMetric", () => {
  it("says which metric decides and why", () => {
    expect(describeWinnerMetric(report())).toBe(
      "The winner is picked by goal conversions, the default for a journey with a goal."
    );
    expect(describeWinnerMetric(report({ winnerMetric: "clicks" }))).toBe(
      "The winner is picked by clicks, the default for a journey without a goal."
    );
    expect(
      describeWinnerMetric(report({ winnerMetricSource: "configured" }))
    ).toBe(
      "The winner is picked by goal conversions, as set on the split step."
    );
  });
});

describe("splitTitles", () => {
  it("uses the step's own label, numbering generic ones", () => {
    const reports = readSplitReports([
      { nodeId: "s1", variants: [] },
      { nodeId: "s2", variants: [] },
    ]);
    const titles = splitTitles(
      [
        { id: "s1", data: { label: "Subject line test" } },
        { id: "s2", data: { label: "Split" } },
      ],
      reports
    );
    expect(titles.get("s1")).toBe("A/B split: Subject line test");
    expect(titles.get("s2")).toBe("A/B split 2");
    expect(splitTitles([], reports.slice(0, 1)).get("s1")).toBe("A/B split");
  });
});

describe("winner metric select", () => {
  it("never offers opens, and names the default", () => {
    expect(winnerMetricOptions(true).map((o) => o.value)).toEqual([
      "",
      "goal_conversions",
      "clicks",
    ]);
    expect(winnerMetricOptions(true)[0].label).toMatch(/^Goal conversions/);
    expect(winnerMetricOptions(false)[0].label).toMatch(/^Clicks/);
  });

  it("maps stored values to choices and back", () => {
    expect(winnerMetricChoice(undefined)).toBe("");
    expect(winnerMetricChoice("opens")).toBe("");
    expect(winnerMetricChoice("clicks")).toBe("clicks");
    expect(winnerMetricPatch("goal_conversions")).toEqual({
      winnerMetric: "goal_conversions",
    });
    expect(winnerMetricPatch("")).toEqual({ winnerMetric: undefined });
    expect(winnerMetricPatch("opens")).toEqual({ winnerMetric: undefined });
  });
});
