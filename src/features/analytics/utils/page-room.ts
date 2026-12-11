import type { ChartKind, ChartSpec, DashboardLimits } from "../contracts";

export interface PageRoom {
  /** No room for another chart on this page. */
  full: boolean;
  /** No room for another table (tables are capped lower than charts). */
  tablesFull: boolean;
}

/**
 * Whether a page can take another chart, and another table. When editing a
 * chart already on the page, pass its id: it does not count against itself.
 */
export function pageRoom(
  charts: readonly Pick<ChartSpec, "id" | "chart">[],
  limits: DashboardLimits,
  editingId?: string
): PageRoom {
  const others = charts.filter((c) => c.id !== editingId);
  return {
    full: others.length >= limits.maxCharts,
    tablesFull:
      others.filter((c) => c.chart === "table").length >= limits.maxTables,
  };
}

/** Why a chart kind cannot be picked on this page, or null when it can. */
export function kindBlockedReason(
  kind: ChartKind,
  room: PageRoom,
  limits: DashboardLimits
): string | null {
  return kind === "table" && room.tablesFull
    ? `A dashboard holds up to ${limits.maxTables} tables.`
    : null;
}
