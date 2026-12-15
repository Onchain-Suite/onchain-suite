"use client";

import { AutomationTrendPlot } from "./automation-trend-plot";
import { ChartCard } from "./chart-card";
import { ChartRangePicker } from "./chart-range-picker";
import { Segmented } from "@/features/automation/components/segmented";
import {
  TREND_GROUP_OPTIONS,
  TREND_KIND_OPTIONS,
} from "@/features/automation/constants/trend-view";
import { useAutomationTrend } from "@/features/automation/hooks/use-automation-trend";
import { useTrendView } from "@/features/automation/hooks/use-trend-view";
import { chartRangeLabel } from "@/features/automation/utils/chart-range";
import { formatCount } from "@/features/automation/utils/report-chart-format";
import { buildTrendView } from "@/features/automation/utils/trend-view";

const KIND_WORDS = {
  all: "",
  company: " with a company email",
  nonCompany: " with a non-company email",
} as const;

/**
 * "Enrolments & deliveries over time", org-wide, over a range picked on the
 * card (kept in the URL). It can isolate company or non-company emails and
 * sum by month. While loading, after a failed read, or when the split cannot
 * be read, the card says so: an empty plot would read as "nothing happened",
 * which is a claim.
 */
export function AutomationTrendChart() {
  const { range, trend } = useAutomationTrend();
  const { kind, group, setKind, setGroup } = useTrendView();
  const label = chartRangeLabel(range);
  const view = buildTrendView(trend.data ?? [], kind, group);
  const isEmpty =
    !trend.data ||
    !view.available ||
    view.points.every((p) => p.entries === 0 && p.delivered === 0);
  const emptyLabel = trend.isError
    ? "Couldn't load this chart. Refresh to try again."
    : trend.isPending
      ? "Loading..."
      : !view.available
        ? "The company / non-company split isn't available right now. Choose All, or refresh to try again."
        : `No automation activity${KIND_WORDS[kind]} in this range (${label})`;
  const note =
    kind !== "all" && view.unknown.entries + view.unknown.delivered > 0
      ? `Not shown: ${formatCount(view.unknown.entries)} enrolments and ${formatCount(view.unknown.delivered)} deliveries whose email kind is unknown (contact deleted, or address not classified).`
      : undefined;

  return (
    <ChartCard
      title="Enrolments & deliveries over time"
      description={`Contacts${KIND_WORDS[kind]} enrolled and messages delivered across your automations, by UTC ${group === "month" ? "month" : "day"}. ${label}.`}
      isEmpty={isEmpty}
      emptyLabel={emptyLabel}
      className="lg:col-span-2"
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Email kind"
            value={kind}
            options={TREND_KIND_OPTIONS}
            onChange={setKind}
          />
          <Segmented
            label="Group by"
            value={group}
            options={TREND_GROUP_OPTIONS}
            onChange={setGroup}
          />
          <ChartRangePicker />
        </div>
      }
    >
      <AutomationTrendPlot points={view.points} note={note} />
    </ChartCard>
  );
}
