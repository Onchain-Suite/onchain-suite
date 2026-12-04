import { describe, expect, it } from "vitest";

import { normalizeSegmentProfiles } from "./segment-profiles";

describe("normalizeSegmentProfiles", () => {
  it("reads the backend envelope: rows under data.data, total under meta", () => {
    // What GET /intelligence/segments/:id/profiles actually sends.
    const envelope = {
      success: true,
      data: { data: [{ id: "c1" }, { id: "c2" }] },
      meta: { page: 1, limit: 25, totalItems: 51, totalPages: 3 },
    };
    expect(normalizeSegmentProfiles(envelope)).toEqual({
      items: [{ id: "c1" }, { id: "c2" }],
      total: 51,
      page: 1,
      limit: 25,
    });
  });

  it("leaves the total unknown rather than 0 when meta is missing", () => {
    expect(
      normalizeSegmentProfiles({ data: [{ id: "c1" }] }).total
    ).toBeUndefined();
  });

  it("survives garbage", () => {
    expect(normalizeSegmentProfiles(null)).toEqual({
      items: [],
      total: undefined,
      page: undefined,
      limit: undefined,
    });
  });
});
