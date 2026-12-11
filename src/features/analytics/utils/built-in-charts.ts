import type {
  BuiltInDashboardId,
  ChartKind,
  ChartSpan,
  ChartSpec,
} from "../contracts";
import { BUILT_IN_LAYOUTS } from "../data/builtin-layouts";
import { makeId } from "./dashboards";

/** Charts that need room to read: a time axis or many columns. */
const WIDE_KINDS: ReadonlySet<ChartKind> = new Set(["line", "area", "table"]);

/**
 * A copied card keeps its width only when the chart needs it. A built-in page
 * stretches a two-bar chart across the row to balance its layout; on a page of
 * your own that is wasted space, so category charts start narrow (the layout
 * editor widens them).
 */
export function copiedSpan(chart: ChartKind, span: ChartSpan): ChartSpan {
  return WIDE_KINDS.has(chart) ? span : 1;
}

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
            span: copiedSpan(
              card.chart,
              card.span === "full" ? (3 as const) : card.span
            ),
          },
        ]
      : []
  );
}
