"use client";

import type { ChartData, ChartKind, MetricId } from "../contracts";
import { metricDef } from "../data/metric-catalog";
import { useAnalyticsPeriod } from "../hooks/use-analytics-period";
import { useAnalyticsSources } from "../hooks/use-analytics-source";
import { resolveMetric } from "../utils/resolve-metric";
import {
  AnalyticsCard,
  CardError,
  CardLoading,
  type CardSpan,
} from "./analytics-card";
import { ResolvedChart } from "./resolved-chart";

interface MetricBodyLiveProps {
  metric: MetricId;
  chart: ChartKind;
  className?: string;
}

/** The live body: fetches this measure's sources and resolves them now. */
function MetricBodyLive({ metric, chart, className }: MetricBodyLiveProps) {
  const period = useAnalyticsPeriod();
  const def = metricDef(metric);
  const { data, loading, error } = useAnalyticsSources(def.sources, period);
  if (loading) return <CardLoading />;
  if (error) return <CardError error={error} />;
  return (
    <ResolvedChart
      data={resolveMetric(metric, data)}
      chart={chart}
      className={className}
    />
  );
}

export interface MetricBodyProps {
  metric: MetricId;
  chart: ChartKind;
  className?: string;
  data?: ChartData | null;
}

/**
 * The body of a measure. With a `data` snapshot (a published link) it draws that
 * frozen data and never fetches, so an anonymous viewer needs no org access;
 * without one it fetches and resolves live.
 */
export function MetricBody({
  metric,
  chart,
  className,
  data,
}: MetricBodyProps) {
  // A snapshot is always a ChartData object; null/undefined means draw live.
  return data ? (
    <ResolvedChart data={data} chart={chart} className={className} />
  ) : (
    <MetricBodyLive metric={metric} chart={chart} className={className} />
  );
}

export interface MetricCardProps {
  title: string;
  meta?: string;
  metric: MetricId;
  chart: ChartKind;
  span?: CardSpan;
  foot?: string;
  own?: boolean;
  onEdit?: () => void;
  /** A frozen snapshot (published link); omit for the live app. */
  data?: ChartData | null;
}

/** A card that shows one measure from the catalog: built-in or user-made. */
export function MetricCard({
  title,
  meta,
  metric,
  chart,
  span = 1,
  foot,
  own,
  onEdit,
  data,
}: MetricCardProps) {
  return (
    <AnalyticsCard
      title={title}
      meta={meta}
      span={span}
      foot={foot}
      own={own}
      onEdit={onEdit}
    >
      <MetricBody metric={metric} chart={chart} data={data} />
    </AnalyticsCard>
  );
}
