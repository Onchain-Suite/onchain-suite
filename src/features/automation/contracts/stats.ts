import type { SplitReport } from "@/automation/contracts/split-stats";

/**
 * `GET /automations/:id/stats` (onchain-backend `stats/entry-stats.ts`,
 * `src/automations/API.md` "Journey report", v2.5 2026-11-30).
 * Rates are percentages with two decimals (`12.5` means 12.5%).
 */
export interface AutomationStatsOverview {
  /** Null when the backend did not send it (unknown), never 0. */
  entries: number | null;
  /** Opt-in confirmation sends for this flow's source forms. */
  optInEmailsSent: number;
  /**
   * Reached the end of the flow. Entries that left early at the goal or an
   * exit rule are counted in `exitedAtGoal` / `exitedByRule`, not here.
   */
  completed: number;
  /** `completed / entries`: the same denominator as the goal rate. */
  completionRate: number | null;
  /** Left early because the goal was met. 0 on an older backend. */
  exitedAtGoal: number;
  /** Left early because an exit rule matched. 0 on an older backend. */
  exitedByRule: number;
  conversions: number;
  conversionRate: number | null;
  /** Attributed revenue; null when unknown or not served (older backend). */
  revenue: number | null;
  /** Distinct entries that met the journey goal. */
  goalConversions: number;
  /** `goalConversions / entries`, as a percentage. */
  goalConversionRate: number | null;
  /**
   * Median time from entry to goal. Absent on an older backend; null when no
   * conversion carries a time yet.
   */
  medianTimeToGoalMs?: number | null;
  /** The goal block. Absent on a backend older than v2.5. */
  goal?: AutomationGoalReport;
  /** One report per split node; `[]` without a split or on an older backend. */
  splits: SplitReport[];
  /**
   * Distinct contacts ever enrolled, by email kind. Null when the backend
   * could not count them (or is older than the classifier); never 0 then.
   */
  emailKinds: EmailKindCounts | null;
}

/**
 * Distinct contacts by email kind (onchain-backend
 * `src/modules/email-classification/API.md`). Every count is contacts, never
 * entries or messages, so `total` can sit below an entries figure.
 */
export interface EmailKindCounts {
  company: number;
  personal: number;
  disposable: number;
  wallet_placeholder: number;
  invalid: number;
  unknown: number;
  total: number;
}

export interface AutomationGoalReport {
  /** Equals `entries`. */
  entered: number;
  /** Equals `goalConversions`. */
  reached: number;
  /** Equals `goalConversionRate`. */
  conversionRate: number;
  /** Null when no conversion carries `timeToGoalMs`. */
  medianTimeToGoalMs: number | null;
  /** How many conversions the median is over (older ones carry no time). */
  timedConversions: number;
  denominator: "entries";
}

/** Query of `GET /automations/:id/stats/time-series`. */
export interface StatsTimeSeriesParams {
  period?: "7days" | "30days" | "90days" | string;
  emailKind?: string;
  event?: string;
  eventScope?: string;
}

/**
 * `GET /automations/:id/stats/revenue`. Revenue and average order value are
 * null when unknown (a conversion the backend could not value), which the UI
 * shows as "-", never $0. The other fields are absent on an older backend.
 */
export type AutomationRevenueStats = {
  revenue?: number | null;
  averageOrderValue?: number | null;
  currency?: string;
  orders?: number;
  unknownValueConversions?: number;
  [key: string]: unknown;
};

/** One day of the org-wide automation trend. `date` is a UTC `YYYY-MM-DD`. */
export type AutomationTimeSeriesPoint = {
  date: string;
  entries: number;
  delivered: number;
  opened: number;
  clicked: number;
};

export type AutomationTimeSeriesResponse = {
  period: string;
  days: number;
  series: AutomationTimeSeriesPoint[];
};

export type AutomationTimeSeriesPeriod = "7days" | "30days" | "90days";

/** Per-node delivery counts from `GET /automations/:id/stats/messages`. */
export type MessageNodeStats = {
  nodeId: string;
  /** "email" | "inapp" | ... (newer backends). */
  channel?: string;
  sent: number;
  delivered: number;
  opened: number;
  /** In-app only; equals `opened`. */
  viewed?: number;
  clicked: number;
  bounced: number;
  failed: number;
  engagementAvailable?: boolean;
};
