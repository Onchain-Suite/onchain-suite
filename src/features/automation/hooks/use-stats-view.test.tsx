import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useStatsView } from "./use-stats-view";

const buildReport = vi.fn();
const fetchSeries = vi.fn();
const fetchDomains = vi.fn();
vi.mock("../automation-report.service", () => ({
  buildAutomationReport: (...a: unknown[]) => buildReport(...a),
  fetchAutomationTimeSeries: (...a: unknown[]) => fetchSeries(...a),
  fetchEmailDomainSummary: (...a: unknown[]) => fetchDomains(...a),
}));
const orgContext = vi.fn();
vi.mock("@/layout/components/org-switcher-context", () => ({
  useOrgSwitcherContextOptional: () => orgContext(),
}));

const report = {
  rows: [],
  automationsTruncated: false,
  totals: {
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
  },
};

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
);

describe("useStatsView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    orgContext.mockReturnValue({ confirmedActiveOrgId: "org1" });
    buildReport.mockResolvedValue(report);
    fetchSeries.mockResolvedValue([]);
    fetchDomains.mockResolvedValue(undefined);
  });

  it("stays loading and fetches nothing without a confirmed org", () => {
    orgContext.mockReturnValue(null);
    const { result } = renderHook(() => useStatsView(), { wrapper });
    expect(result.current.status).toBe("loading");
    expect(buildReport).not.toHaveBeenCalled();
  });

  it("becomes ready with tiles, meters and an update time; zero stays 0", async () => {
    const { result } = renderHook(() => useStatsView(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    if (result.current.status !== "ready") throw new Error("not ready");
    expect(result.current.tiles[0].value).toBe("0");
    expect(result.current.meters.map((m) => m.value)).toEqual([
      null,
      null,
      null,
    ]);
    expect(result.current.updatedAt).toBeInstanceOf(Date);
    expect(result.current.progress).toBeNull();
  });

  it("surfaces an Error message and a fallback for non-errors", async () => {
    buildReport.mockRejectedValue(new Error("boom"));
    const first = renderHook(() => useStatsView(), { wrapper });
    await waitFor(() => expect(first.result.current.status).toBe("error"));
    expect(first.result.current).toMatchObject({ message: "boom" });

    buildReport.mockRejectedValue("nope");
    const second = renderHook(() => useStatsView(), { wrapper });
    await waitFor(() => expect(second.result.current.status).toBe("error"));
    expect(second.result.current).toMatchObject({
      message: "The automation metrics request failed.",
    });
  });

  it("refresh refetches the report", async () => {
    const { result } = renderHook(() => useStatsView(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    if (result.current.status !== "ready") throw new Error("not ready");
    act(() => result.current.status === "ready" && result.current.refresh());
    await waitFor(() => expect(buildReport).toHaveBeenCalledTimes(2));
  });
});
