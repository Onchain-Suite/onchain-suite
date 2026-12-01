/**
 * `GET /automations/:id/stats` (onchain-backend `stats/entry-stats.ts`).
 * Rates are percentages with two decimals (`12.5` means 12.5%).
 */
export interface AutomationStatsOverview {
  entries: number;
  /** Opt-in confirmation sends for this flow's source forms. */
  optInEmailsSent: number;
  completed: number;
  completionRate: number;
  conversions: number;
  conversionRate: number;
  revenue: number;
  /** Entries that met the journey goal (`goal_converted` events). */
  goalConversions: number;
  /** `goalConversions / entries`, as a percentage. */
  goalConversionRate: number;
  /**
   * Median time from entry to goal. Not served yet (a later backend PR adds
   * it); absent or null means "do not show it".
   */
  medianTimeToGoalMs?: number | null;
}
