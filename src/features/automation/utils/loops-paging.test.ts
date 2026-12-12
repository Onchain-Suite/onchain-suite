import { describe, expect, it } from "vitest";

import { loopsPaging } from "./loops-paging";

const base = { perPage: 10 };

describe("loopsPaging", () => {
  it("walks a known total", () => {
    expect(loopsPaging({ ...base, page: 1, total: 25, rowCount: 10 })).toEqual({
      hasPrev: false,
      hasNext: true,
      showingFrom: 1,
      showingTo: 10,
    });
    expect(loopsPaging({ ...base, page: 3, total: 25, rowCount: 5 })).toEqual({
      hasPrev: true,
      hasNext: false,
      showingFrom: 21,
      showingTo: 25,
    });
  });

  it("keeps a real total of 0 as 0 and offers no pages", () => {
    expect(loopsPaging({ ...base, page: 1, total: 0, rowCount: 0 })).toEqual({
      hasPrev: false,
      hasNext: false,
      showingFrom: 0,
      showingTo: 0,
    });
  });

  it("treats an exact multiple as the last page", () => {
    expect(
      loopsPaging({ ...base, page: 2, total: 20, rowCount: 10 }).hasNext
    ).toBe(false);
  });

  it("without a total, a full page means there may be more", () => {
    const full = loopsPaging({
      ...base,
      page: 1,
      total: undefined,
      rowCount: 10,
    });
    expect(full.hasNext).toBe(true);
    expect(full.showingTo).toBe(10);
    expect(
      loopsPaging({ ...base, page: 1, total: undefined, rowCount: 3 }).hasNext
    ).toBe(false);
  });
});
