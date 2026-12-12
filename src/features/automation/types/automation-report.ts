import type { EmailKindCounts } from "../contracts";

export interface AutomationReportRow {
  id: string;
  name: string;
  status: string;
  /**
   * Enrolments, counted the way the Automations list counts "Entries":
   * entries plus double opt-in confirmations still pending. A contact who
   * re-enters counts again, and wallet-only contacts count too.
   */
  captured: number;
  /** Double-opt-in confirmations still pending (included in `captured`). */
  optInEmailsSent: number;
  /** Enrolments that reached the end of the flow, as a percentage. */
  completionRate: number;
  delivered: number;
  opened: number;
  clicked: number;
  openRate: number | null;
  clickRate: number | null;
  /** False when `/stats/messages` failed for this automation - the row then
   *  reads " - " rather than a misleading zero. */
  statsAvailable: boolean;
}

export interface AutomationReportTotals {
  captured: number;
  delivered: number;
  opened: number;
  clicked: number;
  /** Pooled across automations: Σopened / Σ(each row's denominator). */
  openRate: number | null;
  clickRate: number | null;
  /**
   * Org-wide, last 30 days, from `/automations/metrics`. Null when that request
   * failed, so the tile reads "unknown" rather than a made-up 0%.
   */
  completionRate: number | null;
  activeCount: number;
  totalCount: number;
  runningPercent: number | null;
  entriesLast30d: number;
  optInEmailsSent: number;
  /**
   * Distinct contacts enrolled in any automation in the last 30 days, by
   * email kind. Null when `/automations/metrics` failed or could not count.
   */
  emailKinds: EmailKindCounts | null;
}

export interface AutomationReport {
  rows: AutomationReportRow[];
  totals: AutomationReportTotals;
  /** True when the org has more automations than we page through. */
  automationsTruncated: boolean;
}
