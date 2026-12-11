import { describe, expect, it } from "vitest";

import { kindBlockedReason, pageRoom } from "./page-room";

const limits = { maxCharts: 3, maxTables: 1, tableRows: 10 };
const c = (id: string, chart: "line" | "table" = "line") => ({ id, chart });

describe("pageRoom", () => {
  it("is full at the chart limit and tables-full at the table limit", () => {
    expect(pageRoom([c("a"), c("b")], limits)).toEqual({
      full: false,
      tablesFull: false,
    });
    expect(pageRoom([c("a"), c("b"), c("t", "table")], limits)).toEqual({
      full: true,
      tablesFull: true,
    });
  });

  it("does not count the chart being edited against itself", () => {
    const charts = [c("a"), c("b"), c("t", "table")];
    expect(pageRoom(charts, limits, "t")).toEqual({
      full: false,
      tablesFull: false,
    });
  });

  it("only blocks the table kind, and says why", () => {
    const room = { full: false, tablesFull: true };
    expect(kindBlockedReason("table", room, limits)).toBe(
      "A dashboard holds up to 1 tables."
    );
    expect(kindBlockedReason("line", room, limits)).toBeNull();
  });
});
