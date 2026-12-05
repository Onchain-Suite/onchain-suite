import { describe, expect, it } from "vitest";

import type { AudienceSegment } from "../audience.service";
import {
  clampPage,
  handPickedListSegments,
  isSuppressionSegment,
  listBackingTagIds,
  pageSlice,
  toTagRefs,
  userTagNames,
  visibleListSegments,
} from "./audience-page-segments";

const seg = (
  id: string,
  name: string,
  criteria?: Record<string, unknown>
): AudienceSegment => ({ id, name, criteria }) as AudienceSegment;

describe("isSuppressionSegment", () => {
  it("reads criteria.system first, then the legacy name", () => {
    expect(isSuppressionSegment(seg("1", "x", { system: "Suppressed" }))).toBe(
      true
    );
    expect(isSuppressionSegment(seg("2", "Suppressed emails"))).toBe(true);
    expect(
      isSuppressionSegment(seg("3", "Suppressed emails", { system: "other" }))
    ).toBe(false);
    expect(isSuppressionSegment(seg("4", "VIPs"))).toBe(false);
  });

  it("filters the suppression list out of the visible lists", () => {
    const all = [seg("1", "VIPs"), seg("2", "Suppressed Emails")];
    expect(visibleListSegments(all).map((s) => s.id)).toEqual(["1"]);
  });
});

describe("tags", () => {
  it("collects list-backing tag ids and hides them from user tags", () => {
    const lists = [
      seg("1", "A", { tagIds: ["t1", "", 5] }),
      seg("2", "B", { tagIds: ["t2"] }),
      seg("3", "C"),
    ];
    const backing = listBackingTagIds(lists);
    expect([...backing].sort()).toEqual(["t1", "t2"]);
    expect(
      userTagNames(
        [
          { id: "t1", name: "list-a" },
          { id: "t3", name: "whales" },
          { id: "t4", name: "Suppressed-Email" },
        ],
        backing
      )
    ).toEqual(["whales"]);
  });

  it("normalizes raw tags and drops unnamed ones", () => {
    expect(toTagRefs([{ id: 1, name: "a" }, { id: 2 }, { name: "b" }])).toEqual(
      [
        { id: "1", name: "a" },
        { id: "", name: "b" },
      ]
    );
  });
});

describe("handPickedListSegments", () => {
  it("excludes rule-based lists", () => {
    const rule = seg("r", "Rule", { rules: { all: [] } });
    const picked = handPickedListSegments([rule, seg("p", "Picked")]);
    expect(picked.map((s) => s.id)).toEqual(["p"]);
  });
});

describe("paging", () => {
  it("clamps to the last page", () => {
    expect(clampPage(5, 25, 10)).toBe(3);
    expect(clampPage(2, 25, 10)).toBe(2);
    expect(clampPage(3, 0, 10)).toBe(1);
  });

  it("slices one page", () => {
    const items = Array.from({ length: 25 }, (_, i) => i);
    expect(pageSlice(items, 3, 10)).toEqual([20, 21, 22, 23, 24]);
  });
});
