import { describe, expect, it } from "vitest";

import type { AutomationReportTotals } from "../automation-report.service";
import {
  buildRateMeters,
  buildStatTiles,
  domainHint,
  formatPercent,
  meterWidth,
} from "./stats-view";

const totals = (over: Partial<AutomationReportTotals> = {}) =>
  ({
    captured: 0,
    delivered: 0,
    opened: 0,
    clicked: 0,
    openRate: null,
    clickRate: null,
    completionRate: null,
    activeCount: 0,
    totalCount: 0,
    runningPercent: null,
    ...over,
  }) as AutomationReportTotals;

const domains = (over = {}) =>
  ({
    totalContacts: 9,
    withEmail: 7,
    companyDomain: 3,
    consumerDomain: 4,
    ...over,
  }) as never;

describe("formatPercent", () => {
  it("keeps unknown unknown and a real 0 as 0.0%", () => {
    expect(formatPercent(null)).toBeNull();
    expect(formatPercent(0)).toBe("0.0%");
    expect(formatPercent(62.55)).toMatch(/^62\.[56]%$/);
  });
});

describe("meterWidth", () => {
  it("clamps to 0-100 and treats unknown as empty", () => {
    expect(meterWidth(null)).toBe(0);
    expect(meterWidth(-5)).toBe(0);
    expect(meterWidth(0)).toBe(0);
    expect(meterWidth(55)).toBe(55);
    expect(meterWidth(250)).toBe(100);
  });
});

describe("domainHint", () => {
  it("covers error, pending, missing, empty and loaded", () => {
    expect(
      domainHint({ isError: true, isPending: false, domains: undefined })
    ).toBe("contact lookup unavailable");
    expect(
      domainHint({ isError: false, isPending: true, domains: undefined })
    ).toBe("counting company domains…");
    expect(
      domainHint({ isError: false, isPending: false, domains: undefined })
    ).toBe("not available");
    expect(
      domainHint({
        isError: false,
        isPending: false,
        domains: domains({ withEmail: 0 }),
      })
    ).toBe("no contacts have an email address");
    expect(
      domainHint({ isError: false, isPending: false, domains: domains() })
    ).toBe("of 7 emails on file");
  });
});

describe("buildStatTiles", () => {
  it("renders unknown domains and completion as null, real zeros as 0", () => {
    const tiles = buildStatTiles(totals(), undefined, "h");
    const byKey = Object.fromEntries(tiles.map((t) => [t.key, t.value]));
    expect(byKey.domains).toBeNull();
    expect(byKey.completion).toBeNull();
    expect(byKey.captured).toBe("0");
  });
  it("keeps a real 0 company-domain count", () => {
    const tiles = buildStatTiles(totals(), domains({ companyDomain: 0 }), "h");
    expect(tiles.find((t) => t.key === "domains")?.value).toBe("0");
  });
});

describe("buildRateMeters", () => {
  it("passes unknown rates through as null", () => {
    const meters = buildRateMeters(totals());
    expect(meters.map((m) => m.value)).toEqual([null, null, null]);
    expect(meters.map((m) => m.key)).toEqual(["open", "ctr", "running"]);
  });
});
