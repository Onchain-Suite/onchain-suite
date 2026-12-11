import type { BuiltInDashboardId, ChartSpec } from "../contracts";
import { BUILT_IN_LAYOUTS } from "../data/builtin-layouts";
import { makeId } from "./dashboards";

/**
 * The chart cards of a built-in page, as saved charts: the starting point for
 * "start from Overview". Only measure cards carry over. The page's special
 * cards (KPI strip, funnel, cohort grid) are app components, not charts, so
 * they stay on the built-in page.
 */
export function builtInCharts(id: BuiltInDashboardId): ChartSpec[] {
  return BUILT_IN_LAYOUTS[id].flatMap((card) =>
    card.kind === "metric"
      ? [
          {
            id: makeId("c"),
            title: card.title,
            metric: card.metric,
            chart: card.chart,
            span: card.span === "full" ? (3 as const) : card.span,
          },
        ]
      : []
  );
}
