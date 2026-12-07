import { describe, expect, it } from "vitest";

import { buildLoopChips } from "./loops-chips";

describe("buildLoopChips", () => {
  it("builds the four chips in order with their counts", () => {
    const chips = buildLoopChips({ all: 3, active: 2, paused: 1, draft: 0 });
    expect(chips.map((c) => c.key)).toEqual([
      "all",
      "active",
      "paused",
      "draft",
    ]);
    expect(chips[0].label).toBe("All");
    expect(chips.map((c) => c.count)).toEqual([3, 2, 1, 0]);
  });

  it("keeps a real 0 as 0 and an unread count as undefined", () => {
    const chips = buildLoopChips({ all: 0, active: undefined });
    expect(chips[0].count).toBe(0);
    expect(chips[1].count).toBeUndefined();
    expect(chips[3].count).toBeUndefined();
  });

  it("leaves every count unknown before the totals load", () => {
    expect(buildLoopChips(undefined).every((c) => c.count === undefined)).toBe(
      true
    );
  });
});
