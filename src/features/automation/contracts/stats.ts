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

/** What decides a split's winner. Never opens: Apple MPP opens every mail. */
export type SplitWinnerMetric = "clicks" | "goal_conversions";

export interface SplitVariantReport {
  /** The variant's label, e.g. "A" or "holdout". */
  variant: string;
  /** Labelled `control` or `holdout`. */
  isControl: boolean;
  /** False: assigned in the past, no longer a variant of the node. */
  inGraph: boolean;
  entries: number;
  /** Entries with at least one human email click after assignment. */
  clicks: number;
  clickRate: number;
  /** Entries that reached the goal after assignment. */
  goalConversions: number;
  conversionRate: number;
}

export type SplitRecommendationStatus =
  "winner" | "no_clear_winner" | "insufficient_data" | "not_applicable";

export interface SplitRecommendation {
  metric: SplitWinnerMetric;
  status: SplitRecommendationStatus;
  /** Only when `status` is `winner`. */
  winner: string | null;
  /** Leader vs runner-up; null when not computed. */
  z: number | null;
  /** The backend's own sentence, e.g. `"A" beats "B" on goal conversions…`. */
  reason: string;
  rule: {
    minEntriesPerVariant: number;
    minSuccesses: number;
    /** 0-1, e.g. 0.95. */
    confidence: number;
  };
}

export interface SplitReport {
  nodeId: string;
  winnerMetric: SplitWinnerMetric;
  /** `default` when the node has no `winnerMetric` of its own. */
  winnerMetricSource: "configured" | "default";
  variants: SplitVariantReport[];
  recommendation: SplitRecommendation;
}

/** The email kinds the classifier assigns (`EmailKindCounts` minus `total`). */
export type EmailKind =
  | "company"
  | "personal"
  | "disposable"
  | "wallet_placeholder"
  | "invalid"
  | "unknown";

/** `eventScope`: only events after the contact enrolled, or ever. */
export type EntryEventScope = "after_entry" | "any";

/** `groupBy`: one row per enrolment, or one row per contact. */
export type EntryGroupBy = "entry" | "contact";

/**
 * Query for `GET /automations/:id/stats/entries` (onchain-backend, entry
 * filters, 2026-12-04). Every filter is optional; an older backend ignores
 * them all and returns unfiltered entries without `meta.filters`.
 */
export interface EntryListQuery {
  page?: number;
  limit?: number;
  sort?: string;
  /** Comma list of `EmailKind`. */
  emailKind?: string;
  /** Contacts who did this event. */
  event?: string;
  eventScope?: EntryEventScope;
  /** ISO; enrolments with createdAt in [from, to). */
  from?: string;
  to?: string;
  groupBy?: EntryGroupBy;
}

/** One item of `/stats/entries`. Fields after `path` are absent on prod today. */
export interface EntryListItem {
  id: string;
  wallet: string | null;
  email: string | null;
  /** Alias of `enrolledAt`, kept for older readers. */
  timestamp: string;
  outcome: string;
  /** Null when the conversion could not be valued. */
  revenue: number | null;
  path: string;
  enrolledAt?: string;
  contactId?: string | null;
  emailKind?: EmailKind | null;
  matchedEvent?: { name: string; occurredAt: string } | null;
  /** `groupBy=contact` only. */
  firstEnrolledAt?: string;
  lastEnrolledAt?: string;
  enrolments?: number;
}

export interface EntryListMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  /** The filters the backend parsed and applied. Absent on an older backend. */
  filters?: Record<string, unknown>;
}

/**
 * `GET /automations/:id/stats/entry-facets?from&to`: counts to label the
 * filter controls with. 404 on an older backend.
 */
export interface EntryFacets {
  emailKinds: Record<EmailKind, number>;
  /** Event names seen on enrolled contacts, with distinct contacts each. */
  events: { name: string; contacts: number }[];
  window: { from: string | null; to: string | null };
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
