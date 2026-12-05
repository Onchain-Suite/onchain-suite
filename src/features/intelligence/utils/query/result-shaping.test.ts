import { describe, expect, it } from "vitest";

import {
  deriveChatChartSeries,
  describeStructuredAnswer,
  emptyResultMessage,
  findPreferredColumn,
  foldFormattedTwins,
  isRawToolDump,
  isStructuredResult,
  meaningfulStructuredRows,
  normalizeStructuredRows,
} from "./result-shaping";

describe("isStructuredResult", () => {
  it("needs a string kind and a rows array", () => {
    expect(isStructuredResult({ kind: "x", rows: [] })).toBe(true);
    expect(isStructuredResult({ kind: "x" })).toBe(false);
    expect(isStructuredResult(null)).toBe(false);
  });
});

describe("isRawToolDump", () => {
  it("flags raw envelopes but not prose", () => {
    expect(isRawToolDump("Rendered wallet_balances result: {}")).toBe(true);
    expect(isRawToolDump("Rendered run_intelligence_sql results: [..]")).toBe(
      true
    );
    expect(isRawToolDump('{"a":1}')).toBe(true);
    expect(isRawToolDump("1. { a }")).toBe(true);
    expect(isRawToolDump("You have 17 subscribers.")).toBe(false);
  });
});

describe("foldFormattedTwins / normalizeStructuredRows", () => {
  it("lets the formatted twin take the base key and drops the twin", () => {
    expect(
      foldFormattedTwins({
        balance: "131404000000",
        balance_formatted: "131,404",
      })
    ).toEqual({ balance: "131,404" });
  });

  it("keeps the raw value when the twin is empty", () => {
    expect(foldFormattedTwins({ balance: "5", balance_formatted: "" })).toEqual(
      {
        balance: "5",
      }
    );
  });

  it("returns the same row when there are no twins and wraps scalar rows", () => {
    const row = { a: 1 };
    expect(foldFormattedTwins(row)).toBe(row);
    expect(
      normalizeStructuredRows(["x"] as unknown as Array<
        Record<string, unknown>
      >)
    ).toEqual([{ value: "x" }]);
  });
});

describe("meaningfulStructuredRows", () => {
  it("drops rows made only of envelope columns", () => {
    expect(
      meaningfulStructuredRows([
        { updated_at: "t", items: [], cursor_after: null },
      ])
    ).toEqual([]);
    const real = [{ updated_at: "t", symbol: "ETH" }];
    expect(meaningfulStructuredRows(real)).toBe(real);
  });
});

describe("emptyResultMessage", () => {
  it("phrases the empty state per kind", () => {
    expect(emptyResultMessage("transactions")).toMatch(/No transactions/);
    expect(emptyResultMessage("token_holders")).toMatch(/No holders/);
    expect(emptyResultMessage("wallet_balances")).toMatch(/No balances/);
    expect(emptyResultMessage("nft_holdings" as never)).toMatch(/No NFTs/);
    expect(emptyResultMessage("generic_rows")).toMatch(/Nothing was found/);
  });
});

describe("findPreferredColumn", () => {
  it("prefers an exact match over a partial one", () => {
    expect(findPreferredColumn([{ total_count: 1, count: 2 }], ["count"])).toBe(
      "count"
    );
    expect(findPreferredColumn([{ total_count: 1 }], ["count"])).toBe(
      "total_count"
    );
    expect(findPreferredColumn([{ a: 1 }], ["count"])).toBeNull();
  });
});

describe("deriveChatChartSeries", () => {
  it("labels holders by wallet and uses the formatted amount", () => {
    const series = deriveChatChartSeries({
      kind: "token_holders",
      rows: [
        {
          name: "Aerodrome",
          holder: "0xaaa",
          balance: "1",
          balance_formatted: "131,404",
        },
        {
          name: "Aerodrome",
          holder: "0xbbb",
          balance: "2",
          balance_formatted: "60,000",
        },
      ],
    });
    expect(series).toEqual([
      { label: "0xaaa", value: 131404 },
      { label: "0xbbb", value: 60000 },
    ]);
  });

  it("parses real numbers and excludes unknown values instead of coercing them", () => {
    const series = deriveChatChartSeries({
      kind: "generic_rows",
      rows: [
        { label: "sci", count: "1e5" },
        { label: "range", count: "5-6" },
        { label: "text", count: "n/a" },
        { label: "money", count: "$1,200" },
        { label: "pct", count: "12.5%" },
      ],
    });
    expect(series).toEqual([
      { label: "sci", value: 100000 },
      { label: "money", value: 1200 },
      { label: "pct", value: 12.5 },
    ]);
  });

  it("caps at the top eight points", () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({
      label: `L${i}`,
      count: i + 1,
    }));
    expect(deriveChatChartSeries({ kind: "generic_rows", rows })).toHaveLength(
      8
    );
  });

  it("hides the chart when there is nothing to compare", () => {
    expect(
      deriveChatChartSeries({
        kind: "generic_rows",
        rows: [
          { label: "a", count: 0 },
          { label: "b", count: 0 },
        ],
      })
    ).toEqual([]);
    expect(
      deriveChatChartSeries({
        kind: "generic_rows",
        rows: [
          { label: "a", count: 3 },
          { label: "b", count: 3 },
        ],
      })
    ).toEqual([]);
    expect(
      deriveChatChartSeries({
        kind: "generic_rows",
        rows: [{ label: "a", count: 3 }],
      })
    ).toEqual([]);
    expect(
      deriveChatChartSeries({
        kind: "generic_rows",
        rows: [{ label: "a" }, { label: "b" }],
      })
    ).toEqual([]);
  });
});

describe("describeStructuredAnswer", () => {
  const rows2 = [{ symbol: "ETH" }, { symbol: "BTC" }];

  it("skips the table for a single row when prose exists", () => {
    const view = describeStructuredAnswer(
      { kind: "generic_rows", rows: [{ count: 17 }] },
      "You have 17 subscribers."
    );
    expect(view).toMatchObject({
      genericKind: true,
      prose: "You have 17 subscribers.",
      showTable: false,
      showFallback: false,
    });
  });

  it("tabulates 2+ rows alongside prose", () => {
    expect(
      describeStructuredAnswer(
        { kind: "wallet_balances", rows: rows2 },
        "Here you go"
      ).showTable
    ).toBe(true);
  });

  it("shows whatever rows exist when there is no prose, ignoring raw dumps", () => {
    const view = describeStructuredAnswer(
      { kind: "wallet_balances", rows: [{ symbol: "ETH" }] },
      "Rendered wallet_balances result: {...}"
    );
    expect(view.prose).toBe("");
    expect(view.showTable).toBe(true);
  });

  it("falls back when there is neither prose nor rows", () => {
    const view = describeStructuredAnswer(
      { kind: "wallet_balances", rows: [] },
      ""
    );
    expect(view.showTable).toBe(false);
    expect(view.showFallback).toBe(true);
  });

  it("prettifies underscored titles and keeps named ones", () => {
    expect(
      describeStructuredAnswer(
        { kind: "token_holders", title: "bad_title", rows: [] },
        "x"
      ).title
    ).toBe("Token Holders");
    expect(
      describeStructuredAnswer(
        { kind: "token_holders", title: "Top token holders", rows: [] },
        "x"
      ).title
    ).toBe("Top token holders");
    expect(
      describeStructuredAnswer({ kind: "token_holders", rows: [] }, "x")
        .genericKind
    ).toBe(false);
  });
});
