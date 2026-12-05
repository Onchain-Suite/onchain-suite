import { describe, expect, it } from "vitest";

import {
  buildTemplateRows,
  extractTemplateName,
  extractUpdatedAtMs,
  formatTemplateDate,
  pageSlice,
  totalPages,
} from "./template-selector-rows";

const item = (id: string, name: string, updatedAt?: string) =>
  ({ id, name, updatedAt }) as never;

const items = [
  item("a", "Charlie", "2024-01-01T00:00:00Z"),
  item("b", "alpha", "2024-03-01T00:00:00Z"),
  item("c", "Bravo", "2024-02-01T00:00:00Z"),
];

const ids = (rows: { id: string }[]) => rows.map((r) => r.id);

describe("template names and dates", () => {
  it("falls back to Untitled", () => {
    expect(extractTemplateName({ name: "  " })).toBe("Untitled");
    expect(extractTemplateName({ title: " Hi " })).toBe("Hi");
    expect(extractTemplateName(null)).toBe("Untitled");
  });

  it("returns 0 / Saved for missing or invalid dates", () => {
    expect(extractUpdatedAtMs({})).toBe(0);
    expect(extractUpdatedAtMs({ updatedAt: "nope" })).toBe(0);
    expect(formatTemplateDate({})).toBe("Saved");
    expect(formatTemplateDate({ createdAt: "nope" })).toBe("Saved");
    expect(extractUpdatedAtMs({ createdAt: "2024-01-01T00:00:00Z" })).toBe(
      Date.parse("2024-01-01T00:00:00Z")
    );
  });
});

describe("buildTemplateRows", () => {
  it("returns empty for non-arrays", () => {
    expect(buildTemplateRows(undefined, "recent", {})).toEqual([]);
  });

  it("drops items without a usable id", () => {
    const rows = buildTemplateRows(
      [...items, { name: "x" }, item(" ", "blank")],
      "recent",
      {}
    );
    expect(ids(rows)).toEqual(["b", "c", "a"]);
  });

  it("sorts by recent, oldest and name", () => {
    expect(ids(buildTemplateRows(items, "recent", {}))).toEqual([
      "b",
      "c",
      "a",
    ]);
    expect(ids(buildTemplateRows(items, "oldest", {}))).toEqual([
      "a",
      "c",
      "b",
    ]);
    expect(ids(buildTemplateRows(items, "name", {}))).toEqual(["b", "c", "a"]);
  });

  it("puts recently used first, then the rest by edit time", () => {
    const rows = buildTemplateRows(items, "used", { a: 10, c: 20, gone: 99 });
    expect(ids(rows)).toEqual(["c", "a", "b"]);
  });
});

describe("pagination helpers", () => {
  it("computes at least one page", () => {
    expect(totalPages(0)).toBe(1);
    expect(totalPages(6)).toBe(1);
    expect(totalPages(7)).toBe(2);
  });

  it("slices 6 per page", () => {
    const rows = Array.from({ length: 8 }, (_, i) => i);
    expect(pageSlice(rows, 1)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(pageSlice(rows, 2)).toEqual([6, 7]);
  });
});
