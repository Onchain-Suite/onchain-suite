import type { CardSpan } from "../components/analytics-card";
import type { ChartKind, ChartSpan, ChartSpec, MetricId } from "../contracts";
import { metricDef } from "../data/metric-catalog";
import { makeId } from "./dashboards";

/** A new chart for a measure, drawn the way that measure reads best. */
export function newChartSpec(
  metric: MetricId = "new_contacts_by_week",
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

/** Whether a chart follows the period picker or shows the latest numbers. The title already names the data. */
export function describeChart(spec: ChartSpec): string {
  return metricDef(spec.metric).periodic ? "Follows the period" : "Latest";
}

/** A saved width (1, 2 or 3 columns) as the card grid names it. */
export const toCardSpan = (span: ChartSpan): CardSpan =>
  span === 3 ? "full" : span;
