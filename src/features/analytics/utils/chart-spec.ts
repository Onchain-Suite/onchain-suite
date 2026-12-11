import type { CardSpan } from "../components/analytics-card";
import type { ChartKind, ChartSpan, ChartSpec, MetricId } from "../contracts";
import { metricDef } from "../data/metric-catalog";
import { makeId } from "./dashboards";

/** A new chart for a measure, drawn the way that measure reads best. */
export function newChartSpec(
  metric: MetricId = "reach_over_time",
  chart?: ChartKind
): ChartSpec {
  const def = metricDef(metric);
  return {
    id: makeId("c"),
    title: def.label,
    metric,
    chart:
      chart && def.charts.includes(chart) ? chart : (def.charts[0] ?? "bar"),
    span: 1,
  };
}

/** "Wallets reached, as a line chart": how a chart describes itself. */
export function describeChart(spec: ChartSpec): string {
  const def = metricDef(spec.metric);
  return def.periodic
    ? `${def.label} · follows the period`
    : `${def.label} · latest`;
}

/** A saved width (1, 2 or 3 columns) as the card grid names it. */
export const toCardSpan = (span: ChartSpan): CardSpan =>
  span === 3 ? "full" : span;
