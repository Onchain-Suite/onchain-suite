"use client";

import { useState } from "react";

import type { Catalog, ChartKind, ChartSpec, MetricId } from "../contracts";
import { catalogItem } from "./use-catalog";

interface ChartDraft {
  spec: ChartSpec;
  /** Once someone types a title, it stops following the data point. */
  titleTouched: boolean;
  /** Once someone picks a chart type, it stops following the data's shape. */
  chartTouched: boolean;
}

/** The chart being added or edited, before it is saved. */
export function useChartDraft(
  initial: ChartSpec,
  editing: boolean,
  catalog: Catalog | undefined
) {
  const [draft, setDraft] = useState<ChartDraft>({
    spec: initial,
    titleTouched: editing,
    chartTouched: editing,
  });

  const setMetric = (metric: MetricId) =>
    setDraft(({ spec, titleTouched, chartTouched }) => {
      const next = catalogItem(catalog, metric);
      if (!next)
        return { spec: { ...spec, metric }, titleTouched, chartTouched };
      return {
        titleTouched,
        // A new data point has its own shape: let it be fitted again, unless
        // this is an existing chart whose type is already chosen.
        chartTouched: chartTouched && editing,
        spec: {
          ...spec,
          metric,
          chart: next.charts.includes(spec.chart)
            ? spec.chart
            : (next.charts[0] ?? "bar"),
          title: titleTouched ? spec.title : next.label,
        },
      };
    });

  const setTitle = (title: string) =>
    setDraft((d) => ({ ...d, titleTouched: true, spec: { ...d.spec, title } }));

  const setChart = (chart: ChartKind) =>
    setDraft((d) => ({ ...d, chartTouched: true, spec: { ...d.spec, chart } }));

  return {
    spec: draft.spec,
    chartTouched: draft.chartTouched,
    setMetric,
    setTitle,
    setChart,
  };
}
