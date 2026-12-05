import { describe, expect, it } from "vitest";

import {
  finiteNumber,
  isJobPolling,
  isSyncSettled,
  nextSortDir,
  progressPercent,
  resolveContactTotals,
} from "./audience-page-totals";

describe("finiteNumber", () => {
  it("keeps finite numbers and drops everything else", () => {
    expect(finiteNumber(0)).toBe(0);
    expect(finiteNumber(4)).toBe(4);
    expect(finiteNumber("4")).toBeUndefined();
    expect(finiteNumber(Number.NaN)).toBeUndefined();
    expect(finiteNumber(undefined)).toBeUndefined();
  });
});

describe("resolveContactTotals", () => {
  it("prefers meta, then the overview, then the visible rows", () => {
    expect(
      resolveContactTotals({
        meta: { totalItems: 120, totalPages: 12 },
        overview: { total: 99 },
        rowCount: 10,
        pageSize: 10,
      })
    ).toMatchObject({ totalItems: 120, totalPages: 12, total: 99 });
    expect(
      resolveContactTotals({
        meta: null,
        overview: { total: 95, withWallet: 7 },
        rowCount: 10,
        pageSize: 10,
      })
    ).toEqual({ totalItems: 95, totalPages: 10, total: 95, withWallet: 7 });
    expect(
      resolveContactTotals({
        meta: undefined,
        overview: undefined,
        rowCount: 3,
        pageSize: 10,
      })
    ).toEqual({ totalItems: 3, totalPages: 1, total: 3, withWallet: 0 });
  });

  it("never reports fewer than one page", () => {
    expect(
      resolveContactTotals({
        meta: { totalItems: 0 },
        overview: undefined,
        rowCount: 0,
        pageSize: 10,
      }).totalPages
    ).toBe(1);
  });
});

describe("nextSortDir", () => {
  it("cycles desc, asc, off", () => {
    expect(nextSortDir(null)).toBe("desc");
    expect(nextSortDir("desc")).toBe("asc");
    expect(nextSortDir("asc")).toBeNull();
  });
});

describe("job state helpers", () => {
  it("polls only while queued or processing", () => {
    expect(isJobPolling("queued")).toBe(true);
    expect(isJobPolling("processing")).toBe(true);
    expect(isJobPolling("completed")).toBe(false);
    expect(isJobPolling(undefined)).toBe(false);
  });

  it("settles a sync on completed or failed", () => {
    expect(isSyncSettled("completed")).toBe(true);
    expect(isSyncSettled("failed")).toBe(true);
    expect(isSyncSettled("")).toBe(false);
  });

  it("clamps progress to 0-100", () => {
    expect(progressPercent(42.4)).toBe(42);
    expect(progressPercent(250)).toBe(100);
    expect(progressPercent(-5)).toBe(0);
    expect(progressPercent(undefined)).toBe(0);
  });
});
