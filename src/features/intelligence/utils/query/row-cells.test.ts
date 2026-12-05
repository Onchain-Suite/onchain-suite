import { describe, expect, it } from "vitest";

import {
  asRecord,
  columnsFromRows,
  createStructuredRowKey,
  isEmptyCell,
  pickFirstText,
  pickUnknownArray,
  prettifyColumnLabel,
  selectVisibleColumns,
  toRunColumnKeys,
  toRunColumnLabels,
  toRunRows,
} from "./row-cells";

describe("cell helpers", () => {
  it("wraps non-object rows as { value }", () => {
    expect(asRecord("x")).toEqual({ value: "x" });
    expect(asRecord({ a: 1 })).toEqual({ a: 1 });
  });

  it("treats null, empty string, [] and {} as empty but keeps 0 and false", () => {
    for (const v of [null, undefined, "", [], {}]) {
      expect(isEmptyCell(v)).toBe(true);
    }
    for (const v of [0, false, "a", [1], { a: 1 }]) {
      expect(isEmptyCell(v)).toBe(false);
    }
  });

  it("prettifies snake_case labels", () => {
    expect(prettifyColumnLabel("value_usd")).toBe("Value Usd");
  });

  it("unions row keys and hides _formatted twins of present columns", () => {
    expect(
      columnsFromRows([{ holder: "a", balance: 1 }, { balance_formatted: "1" }])
    ).toEqual(["holder", "balance"]);
  });

  it("picks arrays from raw, items and data envelopes", () => {
    expect(pickUnknownArray([1])).toEqual([1]);
    expect(pickUnknownArray({ items: [2] })).toEqual([2]);
    expect(pickUnknownArray({ data: [3] })).toEqual([3]);
    expect(pickUnknownArray("nope")).toEqual([]);
  });

  it("pickFirstText returns the first non-blank string, trimmed", () => {
    expect(pickFirstText(undefined, "  ", 4, " hi ")).toBe("hi");
    expect(pickFirstText(null)).toBeUndefined();
  });
});

describe("createStructuredRowKey", () => {
  it("is stable for the same row and differs by identity", () => {
    const a = createStructuredRowKey({ wallet: "0xabc" }, [], "s");
    expect(createStructuredRowKey({ wallet: "0xabc" }, [], "s")).toBe(a);
    expect(createStructuredRowKey({ wallet: "0xdef" }, [], "s")).not.toBe(a);
    expect(a.startsWith("s-")).toBe(true);
  });
});

describe("selectVisibleColumns", () => {
  const rows = [
    { id: "1", name: "A", sentAt: {}, balance: 1 },
    { id: "2", name: "B", sentAt: {}, balance: 2 },
  ];

  it("drops always-empty and noise columns", () => {
    expect(selectVisibleColumns(rows)).toEqual(["name", "balance"]);
  });

  it("keeps a noise column when explicitly preferred", () => {
    expect(selectVisibleColumns(rows, ["id", "name"])).toEqual(["id", "name"]);
  });

  it("falls back to the non-empty set when denoising removes everything", () => {
    expect(selectVisibleColumns([{ id: "1" }, { id: "2" }])).toEqual(["id"]);
  });

  it("caps at five columns", () => {
    const wide = [{ a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 1 }];
    expect(selectVisibleColumns(wide)).toHaveLength(5);
  });
});

describe("SQL run shaping", () => {
  it("prefers fetched rows over run rows and wraps scalars", () => {
    expect(toRunRows([{ a: 1 }], [{ a: 2 }])).toEqual([{ a: 1 }]);
    expect(toRunRows(undefined, [5])).toEqual([{ value: 5 }]);
    expect(toRunRows(undefined, undefined)).toEqual([]);
  });

  it("reads column keys from key, then legacy name, else from rows", () => {
    expect(
      toRunColumnKeys([{ key: "a" }, { name: "b" }, { label: "x" }, 3], [])
    ).toEqual(["a", "b"]);
    expect(toRunColumnKeys([], [{ z: 1 }])).toEqual(["z"]);
    expect(toRunColumnKeys(undefined, [{ y: 1 }])).toEqual(["y"]);
  });

  it("maps keys to labels only when a label exists", () => {
    const map = toRunColumnLabels([
      { key: "a", label: "Alpha" },
      { key: "b" },
      { name: "c", label: "Gamma" },
    ]);
    expect([...map.entries()]).toEqual([
      ["a", "Alpha"],
      ["c", "Gamma"],
    ]);
    expect(toRunColumnLabels(undefined).size).toBe(0);
  });
});
