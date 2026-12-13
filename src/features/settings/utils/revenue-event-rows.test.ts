import { describe, expect, it } from "vitest";

import {
  appendBlankRow,
  catalogEventNames,
  indexRevenueEventIssues,
  patchRowById,
  removeRowById,
  toDraftRows,
} from "./revenue-event-rows";

describe("toDraftRows", () => {
  it("turns saved events into rows with positional ids", () => {
    expect(
      toDraftRows([
        { eventName: "trade", amountField: "usd" },
        { eventName: "mint" },
      ])
    ).toEqual([
      { id: "saved-0", eventName: "trade", amountField: "usd" },
      { id: "saved-1", eventName: "mint", amountField: "" },
    ]);
  });

  it("returns no rows for missing input", () => {
    expect(toDraftRows(undefined)).toEqual([]);
    expect(toDraftRows([])).toEqual([]);
  });
});

describe("row edits", () => {
  const rows = toDraftRows([{ eventName: "a" }, { eventName: "b" }]);

  it("appends a blank row without touching the others", () => {
    const next = appendBlankRow(rows, "new-0");
    expect(next).toHaveLength(3);
    expect(next[2]).toEqual({ id: "new-0", eventName: "", amountField: "" });
    expect(rows).toHaveLength(2);
  });

  it("patches only the row with that id", () => {
    const next = patchRowById(rows, "saved-1", { eventName: "z" });
    expect(next.map((r) => r.eventName)).toEqual(["a", "z"]);
    expect(rows[1].eventName).toBe("b");
  });

  it("leaves rows alone for an unknown id", () => {
    expect(patchRowById(rows, "nope", { eventName: "x" })).toEqual(rows);
    expect(removeRowById(rows, "nope")).toEqual(rows);
  });

  it("removes by id", () => {
    expect(removeRowById(rows, "saved-0").map((r) => r.id)).toEqual([
      "saved-1",
    ]);
  });
});

describe("indexRevenueEventIssues", () => {
  it("groups issues by row and field, first one winning", () => {
    const out = indexRevenueEventIssues([
      { index: 1, field: "eventName", message: "first" },
      { index: 1, field: "eventName", message: "second" },
      { index: 1, field: "amountField", message: "bad key" },
      { index: 0, field: "eventName", message: "other row" },
    ]);
    expect(out.byRow[1]).toEqual({
      eventName: "first",
      amountField: "bad key",
    });
    expect(out.byRow[0]).toEqual({ eventName: "other row" });
    expect(out.list).toBeUndefined();
  });

  it("keeps list-level issues apart from rows, first one winning", () => {
    const out = indexRevenueEventIssues([
      { index: -1, field: "list", message: "too many" },
      { index: -1, field: "list", message: "again" },
    ]);
    expect(out.list).toBe("too many");
    expect(out.byRow).toEqual({});
  });

  it("is empty for no issues", () => {
    expect(indexRevenueEventIssues([])).toEqual({ byRow: {}, list: undefined });
  });
});

describe("catalogEventNames", () => {
  it("lists the event names", () => {
    expect(
      catalogEventNames({ events: [{ event: "a" }, { event: "b" }] })
    ).toEqual(["a", "b"]);
  });

  it("is empty when the catalog is missing or has no events", () => {
    expect(catalogEventNames(undefined)).toEqual([]);
    expect(catalogEventNames({})).toEqual([]);
  });
});
