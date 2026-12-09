"use client";

import { useQuery } from "@tanstack/react-query";

import { useOrgSwitcherContextOptional } from "@/layout/components/org-switcher-context";

import { automationReportQueries } from "@/automation/automation-report.queries";
import { useChartRange } from "@/automation/hooks/use-chart-range";

/**
 * "Enrolments & deliveries over time" for the active workspace, over the
 * range in the URL. A different range is a different cache entry, so going
 * back to one already seen is instant.
 */
export function useAutomationTrend() {
  const orgSwitcher = useOrgSwitcherContextOptional();
  const organizationId = orgSwitcher?.confirmedActiveOrgId ?? null;
  const { range, query } = useChartRange();

  const trend = useQuery({
    ...automationReportQueries.timeSeries(organizationId, query),
    enabled: Boolean(organizationId),
  });

  return { range, trend };
}
