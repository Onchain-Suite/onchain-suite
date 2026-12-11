import { describe, expect, it } from "vitest";

import { BUILT_IN_PAGES, builtInPage } from "../constants/built-in-pages";
import { BUILT_IN_IDS } from "./dashboards";
import { chartsLabel, headlineFor, madeOn } from "./gallery";

const overview = (
  sent: number,
  open: number,
  active: number,
  conv: number
) => ({
  messagesSent: { value: sent },
  openRate: { value: open },
  activeWallets: { value: active },
  convertedOnchain: { value: conv },
});

describe("built-in pages", () => {
  it("are the four built-in ids, each named once, in order", () => {
    expect(BUILT_IN_PAGES.map((p) => p.id)).toEqual(BUILT_IN_IDS);
    expect(new Set(BUILT_IN_PAGES.map((p) => p.name)).size).toBe(4);
  });

  it("find a page by id, and nothing for a custom dashboard", () => {
    expect(builtInPage("engagement")?.name).toBe("Engagement");
    expect(builtInPage("custom-123")).toBeUndefined();
  });
});

describe("headlineFor", () => {
  it("says what Overview sent and how much was opened", () => {
    expect(headlineFor("overview", overview(1182, 42.35, 0, 0))).toEqual([
      { value: "1,182", label: "sent" },
      { value: "42.4%", label: "opened" },
    ]);
  });

  it("gives each page its own figure", () => {
    const o = overview(1182, 42.35, 310, 25);
    expect(headlineFor("engagement", o)).toEqual([
      { value: "42.4%", label: "opened" },
    ]);
    expect(headlineFor("conversions", o)).toEqual([
      { value: "25", label: "converted on chain" },
    ]);
    expect(headlineFor("retention", o)).toEqual([
      { value: "310", label: "active wallets" },
      { value: "25", label: "converted on chain" },
    ]);
  });

  it("claims nothing before anything is measured", () => {
    for (const id of BUILT_IN_IDS) {
      expect(headlineFor(id, overview(0, 0, 0, 0))).toEqual([]);
      expect(headlineFor(id, undefined)).toEqual([]);
    }
  });

  it("leaves out the retention parts that are zero", () => {
    expect(headlineFor("retention", overview(0, 0, 310, 0))).toEqual([
      { value: "310", label: "active wallets" },
    ]);
  });
});

it("labels chart counts", () => {
  expect(chartsLabel(0)).toBe("No charts yet");
  expect(chartsLabel(1)).toBe("1 chart");
  expect(chartsLabel(4)).toBe("4 charts");
});

it("dates a dashboard card, or leaves it out when unknown", () => {
  expect(madeOn("2026-12-06T12:00:00Z")).toBe("Dec 6, 2026");
  expect(madeOn(null)).toBeNull();
});
