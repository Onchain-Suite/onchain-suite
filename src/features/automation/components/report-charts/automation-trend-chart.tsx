"use client";

import { AutomationTrendPlot } from "./automation-trend-plot";
import { ChartCard } from "./chart-card";
import { ChartRangePicker } from "./chart-range-picker";
import { useAutomationTrend } from "@/features/automation/hooks/use-automation-trend";
import { chartRangeLabel } from "@/features/automation/utils/chart-range";

/**
 * "Enrolments & deliveries over time", org-wide, over a range picked on the
 * card (kept in the URL). While loading or after a failed read the card says
 * so: an empty plot would read as "nothing happened", which is a claim.
 */
export function AutomationTrendChart() {
  const { range, trend } = useAutomationTrend();
  const series = trend.data ?? [];
  const label = chartRangeLabel(range);
  const isEmpty =
    !trend.data || series.every((p) => p.entries === 0 && p.delivered === 0);
  const emptyLabel = trend.isError
    ? "Couldn't load this chart. Refresh to try again."
    : trend.isPending
      ? "Loading..."
      : `No automation activity in this range (${label})`;

  return (
    <ChartCard
      title="Enrolments & deliveries over time"
      description={`Contacts enrolled and messages delivered across your automations, by UTC day. ${label}.`}
      isEmpty={isEmpty}
      emptyLabel={emptyLabel}
      className="lg:col-span-2"
      action={<ChartRangePicker />}
    >
      <AutomationTrendPlot series={series} />
    </ChartCard>
  );
}
