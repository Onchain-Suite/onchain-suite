import { describe, expect, it } from "vitest";

import {
  selectAudienceLists,
  selectCampaignSegments,
  selectTagLists,
  toCampaignSegment,
} from "./audience-options";

describe("toCampaignSegment", () => {
  it("reads the member count from size, then matchCount", () => {
    expect(toCampaignSegment({ id: "s1", name: "A", size: 7 })?.count).toBe(7);
    expect(
      toCampaignSegment({ id: "s1", name: "A", size: null, matchCount: 3 })
        ?.count
    ).toBe(3);
    expect(toCampaignSegment({ id: "s1", title: "T" })?.count).toBe(0);
  });

  it("rejects entries without an id or a name", () => {
    expect(toCampaignSegment({ name: "A" })).toBeNull();
    expect(toCampaignSegment("x")).toBeNull();
  });
});

describe("selectCampaignSegments", () => {
  it("unwraps envelopes and drops invalid rows", () => {
    const out = selectCampaignSegments({
      data: { items: [{ id: "a", name: "A", starred: true }, { id: "b" }] },
    });
    expect(out.map((s) => s.id)).toEqual(["a"]);
    expect(out[0]?.starred).toBe(true);
  });
});

describe("selectTagLists", () => {
  it("maps tags to tag: selections with the first available count", () => {
    const out = selectTagLists([
      { name: "vip", profileCount: 4 },
      { name: "", count: 1 },
    ]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ id: "tag:vip", name: "vip", count: 4 });
  });
});

describe("selectAudienceLists", () => {
  it("excludes the suppression list and filters reachableVia", () => {
    const out = selectAudienceLists([
      { id: "1", name: "Suppressed Emails" },
      { id: "2", name: "x", criteria: { system: "suppressed" } },
      { id: "3", name: "Whales", count: 9, reachableVia: ["email", "push"] },
    ]);
    expect(out.map((l) => l.id)).toEqual(["3"]);
    expect(out[0]?.reachableVia).toEqual(["email", "push"]);
    expect(out[0]?.count).toBe(9);
  });
});
