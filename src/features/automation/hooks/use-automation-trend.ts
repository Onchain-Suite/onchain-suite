"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchAutomationTimeSeries } from "@/features/automation/automation-report.service";
import { useChartRange } from "@/features/automation/hooks/use-chart-range";
import { useOrgSwitcherContextOptional } from "@/features/common/layout/components/org-switcher-context";

/**
 * "Enrolments & deliveries over time" for the active workspace, over the
 * range in the URL. A different range is a different cache entry, so going
 * back to one already seen is instant.
 */
export function useAutomationTrend() {
  const orgSwitcher = useOrgSwitcherContextOptional();
  const organizationId = orgSwitcher?.confirmedActiveOrgId ?? null;
  const { range, query } = useChartRange();

  // Under the Stats tab's ["reports", "automation"] root, so Refresh reloads it.
  const trend = useQuery({
    queryKey: ["reports", "automation", "time-series", organizationId, query],
    queryFn: ({ signal }) => fetchAutomationTimeSeries(query, { signal }),
    enabled: Boolean(organizationId),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });

  return { range, trend };
}
