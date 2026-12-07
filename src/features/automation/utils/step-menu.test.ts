import { describe, expect, it } from "vitest";

import {
  filterGroups,
  groupIndexOf,
  groupStarts,
  isInPage,
  navigatedAt,
  type NavState,
  pageModel,
  pageStartIndex,
  showColumns,
} from "./step-menu";
import type { StepMenuGroup } from "@/automation/types/step-menu";

const item = (id: string, hint = "") => ({
  id,
  label: id,
  hint,
  icon: null,
});
const G: StepMenuGroup[] = [
  { label: "A", items: [item("a1"), item("a2"), item("a3", "send mail")] },
  { label: "B", items: [item("b1"), item("b2")] },
];

describe("filterGroups", () => {
  it("keeps everything for an empty or blank query", () => {
    expect(filterGroups(G, "")).toHaveLength(2);
    expect(filterGroups(G, "   ")[0].items).toHaveLength(3);
  });
  it("matches label and hint case-insensitively and drops empty groups", () => {
    const r = filterGroups(G, " MAIL ");
    expect(r).toHaveLength(1);
    expect(r[0].items.map((i) => i.id)).toEqual(["a3"]);
  });
  it("returns nothing when nothing matches or there are no groups", () => {
    expect(filterGroups(G, "zzz")).toEqual([]);
    expect(filterGroups([], "a")).toEqual([]);
  });
});

describe("groupStarts / groupIndexOf", () => {
  it("computes flat starts", () => {
    expect(groupStarts(G)).toEqual([0, 3]);
    expect(groupStarts([])).toEqual([]);
  });
  it("finds the group for an index, defaulting to 0", () => {
    expect(groupIndexOf([0, 3], 2)).toBe(0);
    expect(groupIndexOf([0, 3], 3)).toBe(1);
    expect(groupIndexOf([], 5)).toBe(0);
  });
});

describe("pageModel", () => {
  it("is not paged unless asked and over one page", () => {
    expect(pageModel(false, 20, 0).paged).toBe(false);
    expect(pageModel(true, 6, 0).paged).toBe(false);
    expect(pageModel(false, 20, 0).pageEnd).toBe(20);
  });
  it("tracks the page of the highlight and clamps the last page", () => {
    expect(pageModel(true, 14, 7)).toMatchObject({
      paged: true,
      pageCount: 3,
      page: 1,
      pageStart: 6,
      pageEnd: 12,
    });
    expect(pageModel(true, 14, 13)).toMatchObject({ page: 2, pageEnd: 14 });
    expect(pageModel(true, 14, 99).page).toBe(2);
  });
  it("isInPage respects the range", () => {
    const m = pageModel(true, 14, 7);
    expect(isInPage(m, 5)).toBe(false);
    expect(isInPage(m, 6)).toBe(true);
    expect(isInPage(m, 12)).toBe(false);
    expect(isInPage(pageModel(false, 14, 0), 13)).toBe(true);
  });
  it("pageStartIndex clamps", () => {
    expect(pageStartIndex(-1, 3)).toBe(0);
    expect(pageStartIndex(9, 3)).toBe(12);
  });
});

describe("showColumns", () => {
  it("needs 2+ groups, more than six options, and no paging", () => {
    const big: StepMenuGroup[] = [
      { label: "A", items: Array.from({ length: 4 }, (_, i) => item(`a${i}`)) },
      { label: "B", items: Array.from({ length: 3 }, (_, i) => item(`b${i}`)) },
    ];
    expect(showColumns(big, false)).toBe(true);
    expect(showColumns(big, true)).toBe(false);
    expect(showColumns(G, false)).toBe(false);
    expect(showColumns([big[0]], false)).toBe(false);
  });
});

function nav(over: Partial<NavState> = {}): NavState {
  return {
    at: 0,
    flatLength: 5,
    pages: pageModel(false, 5, 0),
    columns: false,
    starts: [0, 3],
    sizes: [3, 2],
    ...over,
  };
}

describe("navigatedAt", () => {
  it("moves up and down within bounds", () => {
    expect(navigatedAt("ArrowDown", nav({ at: 4 }))).toBe(4);
    expect(navigatedAt("ArrowDown", nav({ at: 1 }))).toBe(2);
    expect(navigatedAt("ArrowUp", nav({ at: 0 }))).toBe(0);
    expect(navigatedAt("ArrowUp", nav({ at: 3 }))).toBe(2);
  });
  it("yields -1 going down an empty list", () => {
    expect(navigatedAt("ArrowDown", nav({ at: 0, flatLength: 0 }))).toBe(-1);
  });
  it("ignores non-navigation keys and left/right on a plain list", () => {
    expect(navigatedAt("Enter", nav())).toBeNull();
    expect(navigatedAt("a", nav())).toBeNull();
    expect(navigatedAt("ArrowRight", nav())).toBeNull();
  });
  it("steps whole pages when paged, clamped at both ends", () => {
    const pages = pageModel(true, 14, 7);
    expect(
      navigatedAt("ArrowRight", nav({ at: 7, flatLength: 14, pages }))
    ).toBe(12);
    expect(
      navigatedAt("ArrowLeft", nav({ at: 7, flatLength: 14, pages }))
    ).toBe(0);
    const first = pageModel(true, 14, 0);
    expect(
      navigatedAt("ArrowLeft", nav({ at: 0, flatLength: 14, pages: first }))
    ).toBe(0);
  });
  it("jumps columns keeping the row, clamped to the target size", () => {
    const base = nav({ columns: true });
    expect(navigatedAt("ArrowRight", { ...base, at: 1 })).toBe(4);
    expect(navigatedAt("ArrowRight", { ...base, at: 2 })).toBe(4);
    expect(navigatedAt("ArrowLeft", { ...base, at: 4 })).toBe(1);
    expect(navigatedAt("ArrowLeft", { ...base, at: 0 })).toBe(0);
  });
  it("does not jump with a single group", () => {
    expect(
      navigatedAt("ArrowRight", nav({ columns: true, sizes: [3], starts: [0] }))
    ).toBeNull();
  });
});
