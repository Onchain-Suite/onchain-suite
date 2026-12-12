import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AutomationStats } from "./use-automation-stats";
import { useStatsTab } from "./use-stats-tab";

const useEntryStats = vi.fn();
vi.mock("./use-entry-stats", () => ({
  useEntryStats: (...a: unknown[]) => useEntryStats(...a),
}));

const setEntryFilters = vi.fn();
const stats = (over: Record<string, unknown> = {}, filters = {}) =>
  ({
    statsOverview: { emailKinds: null, goalConversions: 0 },
    hasGoal: false,
    automationId: "a1",
    enabled: true,
    entryFilters: { from: null, to: null, ...filters },
    setEntryFilters,
    ...over,
  }) as unknown as AutomationStats;

describe("useStatsTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useEntryStats.mockReturnValue({
      facets: { emailKindsComplete: false },
    });
  });

  it("showGoal needs a goal or a conversion; 0 conversions is no goal", () => {
    const none = renderHook(() => useStatsTab(stats()));
    expect(none.result.current.showGoal).toBe(false);
    const goal = renderHook(() => useStatsTab(stats({ hasGoal: true })));
    expect(goal.result.current.showGoal).toBe(true);
    const conv = renderHook(() =>
      useStatsTab(
        stats({ statsOverview: { emailKinds: null, goalConversions: 2 } })
      )
    );
    expect(conv.result.current.showGoal).toBe(true);
  });

  it("starts at page 1, keeps a chosen page, and resets when filters change", () => {
    let filters = {};
    const { result, rerender } = renderHook(() =>
      useStatsTab(stats({}, filters))
    );
    expect(useEntryStats).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, automationId: "a1" })
    );
    act(() => result.current.setPage(3));
    expect(useEntryStats).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 3 })
    );
    filters = { status: "x" };
    rerender();
    expect(useEntryStats).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1 })
    );
  });

  it("selectWindow merges a window into the filters and clearWindow nulls it", () => {
    const { result } = renderHook(() => useStatsTab(stats({}, { q: "k" })));
    act(() =>
      result.current.selectWindow({ from: "2026-12-01", to: "2026-12-02" })
    );
    expect(setEntryFilters).toHaveBeenLastCalledWith({
      from: "2026-12-01",
      to: "2026-12-02",
      q: "k",
    });
    act(() => result.current.clearWindow());
    expect(setEntryFilters).toHaveBeenLastCalledWith({
      from: null,
      to: null,
      q: "k",
    });
  });

  it("falls back to the all-time panel with no window", () => {
    const kinds = { business: 1 };
    const { result } = renderHook(() =>
      useStatsTab(
        stats({ statsOverview: { emailKinds: kinds, goalConversions: 0 } })
      )
    );
    expect(result.current.panel.kinds).toBe(kinds);
  });
});
