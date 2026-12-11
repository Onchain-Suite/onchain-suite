"use client";

import { useState } from "react";

import type { Catalog, ChartKind, ChartSpec, MetricId } from "../contracts";
import { catalogItem } from "./use-catalog";

interface ChartDraft {
  spec: ChartSpec;
  /** Once someone types a title, it stops following the data point. */
  titleTouched: boolean;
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
  });

  const setMetric = (metric: MetricId) =>
    setDraft(({ spec, titleTouched }) => {
      const next = catalogItem(catalog, metric);
      if (!next) return { spec: { ...spec, metric }, titleTouched };
      return {
        titleTouched,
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
    setDraft(({ spec }) => ({ titleTouched: true, spec: { ...spec, title } }));

  const setChart = (chart: ChartKind) =>
    setDraft((d) => ({ ...d, spec: { ...d.spec, chart } }));

  return { spec: draft.spec, setMetric, setTitle, setChart };
}
