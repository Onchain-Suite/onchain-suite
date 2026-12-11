"use client";

import type { ChartSpec } from "../contracts";
import { useAnalyticsView } from "../hooks/use-analytics-view";
import { catalogItem, useCatalog } from "../hooks/use-catalog";
import { useStoredChartData } from "../hooks/use-chart-data";
import { useDashboardDialogs } from "../stores/dashboard-dialogs.store";
import { describeChart, toCardSpan } from "../utils/chart-spec";
import { AnalyticsCard, CardError, CardLoading } from "./analytics-card";
import { NeedsSetup } from "./needs-setup";
import { ResolvedChart } from "./resolved-chart";

interface StoredChartCardProps {
  chart: ChartSpec;
}

/** A chart someone saved on a dashboard: its numbers come from the server. */
export function StoredChartCard({ chart }: StoredChartCardProps) {
  const { data, isPending, error } = useStoredChartData(chart);
  const { locked } = useAnalyticsView();
  const { data: catalog } = useCatalog();
  const editChart = useDashboardDialogs((s) => s.editChart);
  const missing = catalogItem(catalog, chart.metric)?.missing ?? [];
  const nothingYet = !data || data.rows.length === 0;

  return (
    <AnalyticsCard
      title={chart.title}
      meta={describeChart(chart)}
      span={toCardSpan(chart.span)}
      own
      onEdit={locked ? undefined : () => editChart(chart)}
    >
      {isPending ? (
        <CardLoading />
      ) : error ? (
        <CardError error={error} />
      ) : missing.length > 0 && nothingYet ? (
        <NeedsSetup missing={missing} />
      ) : data ? (
        <ResolvedChart data={data} chart={chart.chart} />
      ) : null}
    </AnalyticsCard>
  );
}
