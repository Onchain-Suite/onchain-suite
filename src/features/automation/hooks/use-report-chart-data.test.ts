import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { AutomationReportRow } from "../automation-report.service";
import {
  useCapturedChartData,
  useEngagementChartData,
  useFunnelChartData,
  useTrendChartData,
} from "./use-report-chart-data";

const rows = [
  {
    id: "a",
    name: "A",
    status: "active",
    captured: 3,
    delivered: 2,
    openRate: 50,
    clickRate: 0,
    statsAvailable: true,
  },
] as unknown as AutomationReportRow[];

describe("report chart data hooks", () => {
  it("memoises per input and tolerates empty input", () => {
    const series = [
      { date: "2026-10-26", entries: 1, delivered: 0, opened: 0, clicked: 0 },
    ];
    const { result, rerender } = renderHook(() => useTrendChartData(series));
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
    expect(renderHook(() => useTrendChartData([])).result.current.data).toEqual(
      []
    );
  });

  it("builds funnel, captured and engagement data", () => {
    expect(
      renderHook(() => useFunnelChartData(0, 0, 0)).result.current
    ).toHaveLength(3);
    expect(
      renderHook(() => useCapturedChartData(rows)).result.current.data
    ).toEqual([{ name: "A", captured: 3 }]);
    expect(
      renderHook(() => useEngagementChartData(rows)).result.current
    ).toEqual([{ name: "A", openRate: 50, clickRate: 0 }]);
    expect(renderHook(() => useEngagementChartData([])).result.current).toEqual(
      []
    );
  });
});
