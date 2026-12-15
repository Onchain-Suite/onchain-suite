import type { BuiltInDashboardId, ChartKind } from "../contracts";
import { BUILT_IN_LAYOUTS } from "../data/builtin-layouts";

/**
 * The chart types a built-in page draws, each once, in page order. Pages also
 * hold special cards (a KPI strip, a funnel, a cohort grid); those are app
 * components, not chart types, so they are not listed.
 */
export function builtInKinds(id: BuiltInDashboardId): ChartKind[] {
  const kinds = BUILT_IN_LAYOUTS[id].flatMap((card) =>
    card.kind === "metric" ? [card.chart] : []
  );
  return Array.from(new Set(kinds));
}
