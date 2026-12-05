import { describe, expect, it } from "vitest";

import {
  buildTagIdByName,
  buildTagMetaByName,
  formatUpdated,
  parseTagMembersPage,
  readNumberField,
  tagCountLabel,
  tagUpdatedLabel,
  totalFromMeta,
} from "./audience-tags";

describe("totalFromMeta", () => {
  it("reads totalItems, total or count", () => {
    expect(totalFromMeta({ meta: { totalItems: 7 } })).toBe(7);
    expect(totalFromMeta({ meta: { total: "9" } })).toBe(9);
    expect(totalFromMeta({ meta: { count: 3 } })).toBe(3);
  });
  it("is null when unknown", () => {
    expect(totalFromMeta(null)).toBeNull();
    expect(totalFromMeta([])).toBeNull();
    expect(totalFromMeta({})).toBeNull();
    expect(totalFromMeta({ meta: { total: "abc" } })).toBeNull();
  });
});

describe("readNumberField", () => {
  it("takes the first finite numeric field", () => {
    expect(readNumberField({ a: "x", b: "4" }, ["a", "b"])).toBe(4);
    expect(readNumberField({ a: "" }, ["a"])).toBeNull();
    expect(readNumberField({ a: 0 }, ["a"])).toBe(0);
  });
});

describe("formatUpdated", () => {
  const now = Date.parse("2026-01-10T12:00:00Z");
  it("is relative when recent", () => {
    expect(formatUpdated("2026-01-10T11:59:30Z", now)).toBe("just now");
    expect(formatUpdated("2026-01-10T11:59:00Z", now)).toBe("1 min ago");
    expect(formatUpdated("2026-01-10T09:00:00Z", now)).toBe("3 hours ago");
    expect(formatUpdated("2026-01-09T12:00:00Z", now)).toBe("1 day ago");
  });
  it("is a date when older and null when invalid", () => {
    expect(formatUpdated("2025-01-01T00:00:00Z", now)).toMatch(/2025/);
    expect(formatUpdated("nope", now)).toBeNull();
    expect(formatUpdated(undefined, now)).toBeNull();
  });
});

describe("tag maps", () => {
  const tags = [
    { id: "t1", name: "whale", contactCount: 12, updatedAt: "2026-01-01" },
    { name: "no-id" },
  ];
  it("maps names to ids, skipping tags without one", () => {
    expect([...buildTagIdByName(tags)]).toEqual([["whale", "t1"]]);
  });
  it("reads count and updated time", () => {
    const meta = buildTagMetaByName(tags);
    expect(meta.get("whale")).toEqual({ count: 12, updatedAt: "2026-01-01" });
    expect(meta.get("no-id")).toEqual({ count: null, updatedAt: undefined });
  });
});

describe("labels", () => {
  it("prefers the object count, keeps 0, and never turns unknown into 0", () => {
    expect(tagCountLabel(5, 9, false)).toBe("5");
    expect(tagCountLabel(null, 0, false)).toBe("0");
    expect(tagCountLabel(null, null, false)).toBe("-");
    expect(tagCountLabel(null, undefined, true)).toBe("…");
    expect(tagCountLabel(1200, undefined, false)).toBe("1,200");
  });
  it("falls back for the updated cell", () => {
    expect(tagUpdatedLabel("2 days ago", true)).toBe("2 days ago");
    expect(tagUpdatedLabel(null, true)).toBe("…");
    expect(tagUpdatedLabel(null, false)).toBe("-");
  });
});

describe("parseTagMembersPage", () => {
  it("handles arrays, items and data shapes", () => {
    expect(parseTagMembersPage([{ id: "a" }])).toEqual({
      items: [{ id: "a" }],
      total: 1,
      totalPages: 1,
    });
    expect(
      parseTagMembersPage({
        data: [{ id: "a" }],
        meta: { totalItems: 80, totalPages: 4 },
      })
    ).toEqual({ items: [{ id: "a" }], total: 80, totalPages: 4 });
    expect(parseTagMembersPage(undefined).items).toEqual([]);
  });
});
