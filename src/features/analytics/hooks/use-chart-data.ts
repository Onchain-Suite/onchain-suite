"use client";

import { useQuery } from "@tanstack/react-query";

import { analyticsQueries } from "../analytics.queries";
import type {
  AnalyticsPeriod,
  ChartData,
  ChartSpec,
  MetricId,
} from "../contracts";
import { useAnalyticsView } from "./use-analytics-view";

interface ChartDataState {
  data: ChartData | undefined;
  isPending: boolean;
  error: Error | null;
}

/**
 * The numbers for one saved chart. Every chart on the open dashboard shares one
 * request (the server resolves a whole page at once), and the cache entry does
 * not depend on card order, so rearranging the page never refetches.
 */
export function useStoredChartData(chart: ChartSpec): ChartDataState {
  const { dashboard, period } = useAnalyticsView();
  const charts = dashboard?.charts ?? [];
  const query = useQuery({
    ...analyticsQueries.chartData(period, charts),
    enabled: charts.some((c) => c.id === chart.id),
    select: (res) => res.charts.find((c) => c.id === chart.id)?.data,
  });
  return {
    data: query.data,
    isPending: query.isPending,
    error: query.error,
  };
}

const PREVIEW_ID = "preview";

/** The numbers behind a chart that is being drafted, before it is saved. */
export function useChartPreview(
  metric: MetricId,
  period: AnalyticsPeriod
): ChartDataState {
  const query = useQuery({
    ...analyticsQueries.chartData(period, [{ id: PREVIEW_ID, metric }]),
    select: (res) => res.charts[0]?.data,
  });
  return {
    data: query.data,
    isPending: query.isPending,
    error: query.error,
  };
}
