import type { ChartSpan, ChartSpec } from "../contracts";

/** The same charts with one card's width changed. */
export function withSpan(
  charts: readonly ChartSpec[],
  id: string,
  span: ChartSpan
): ChartSpec[] {
  return charts.map((c) => (c.id === id ? { ...c, span } : c));
}

/** The same charts without one. */
export function withoutChart(
  charts: readonly ChartSpec[],
  id: string
): ChartSpec[] {
  return charts.filter((c) => c.id !== id);
}

/** Whether a draft layout differs from what is saved (order, width or set). */
export function layoutChanged(
  saved: readonly ChartSpec[],
  draft: readonly ChartSpec[]
): boolean {
  return (
    saved.length !== draft.length ||
    saved.some((c, i) => c.id !== draft[i]?.id || c.span !== draft[i]?.span)
  );
}
