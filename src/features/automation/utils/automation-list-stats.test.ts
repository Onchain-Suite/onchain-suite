import { describe, expect, it } from "vitest";

import {
  buildListStats,
  buildTabCounts,
  pageCountFor,
} from "./automation-list-stats";
import type { Automation } from "@/automation/types";

const row = (status: Automation["status"]): Automation => ({
  id: status,
  name: status,
  description: "",
  trigger: { type: "t", event: "e" },
  status,
  entries: 0,
  conversions: 0,
  conversionRate: 0,
  revenue: null,
  lastTriggered: "-",
  createdAt: "-",
});

describe("buildListStats", () => {
  it("uses metrics when sent", () => {
    expect(
      buildListStats({ active: 3, entries: 10, conversions: 2, revenue: 5 }, [])
    ).toEqual({ active: 3, entries: 10, conversions: 2, revenue: 5 });
  });

  it("falls back to visible active rows when metrics are missing (error response)", () => {
    const s = buildListStats(undefined, [row("active"), row("paused")]);
    expect(s.active).toBe(1);
    expect(s.revenue).toBeNull();
  });

  it("ignores non-numeric metric fields and keeps null revenue unknown", () => {
    const bad = { active: "3", revenue: null } as never;
    expect(buildListStats(bad, [])).toMatchObject({
      active: 0,
      revenue: null,
    });
  });
});

describe("buildTabCounts", () => {
  const stats = { active: 4, entries: 0, conversions: 0, revenue: null };
  const fb = { drafts: 2, savedTemplates: 1, protocolTemplates: 5 };

  it("prefers server counts and adds protocol templates", () => {
    expect(
      buildTabCounts({ active: 9, drafts: 8, templates: 7 }, stats, fb)
    ).toEqual({ active: 9, drafts: 8, templates: 12 });
  });

  it("falls back per field when counts are absent or partial", () => {
    expect(buildTabCounts(undefined, stats, fb)).toEqual({
      active: 4,
      drafts: 2,
      templates: 6,
    });
    expect(buildTabCounts({ drafts: 0 }, stats, fb).drafts).toBe(0);
  });
});

describe("pageCountFor", () => {
  it("is at least one page for empty, undefined or negative totals", () => {
    expect(pageCountFor(0, 20)).toBe(1);
    expect(pageCountFor(undefined, 20)).toBe(1);
    expect(pageCountFor(-5, 20)).toBe(1);
  });
  it("rounds up", () => {
    expect(pageCountFor(21, 20)).toBe(2);
    expect(pageCountFor(40, 20)).toBe(2);
  });
});
