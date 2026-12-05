import type { HumanEngagement } from "./human-engagement";

/** Page query of `GET /campaigns/:id/activity`. */
export interface CampaignActivityParams {
  page?: number;
  limit?: number;
}

/**
 * Engagement analytics (docs/backend.md). Rates are percentages (2 dp);
 * open/click denominators use `delivered` when ACS delivery events exist,
 * falling back to `sent`.
 */
/**
 * `humanClicks`, `humanClickRate` and `opens` (the human-first block, backend
 * 2026-11-22) come from {@link HumanEngagement}; all optional, absent on
 * older data. Read them through `utils/human-engagement.ts`.
 */
export interface CampaignEmailFunnel extends HumanEngagement {
  sent?: number;
  delivered?: number;
  failed?: number;
  bounces?: number;
  complaints?: number;
  suppressed?: number;
  unsubscribes?: number;
  uniqueOpens?: number;
  totalClicks?: number;
  uniqueClicks?: number;
  deliveryRate?: number;
  /** Over everyone the campaign was sent to. */
  openRateOfAudience?: number;
  clickRateOfAudience?: number;
  /** Over what actually arrived - what every ESP reports for a finished send. */
  openRateOfDelivered?: number;
  clickRateOfDelivered?: number;
  /** @deprecated Computed over `sent`; the name never stated its denominator. */
  openRate?: number;
  /** @deprecated Computed over `sent`. */
  clickRate?: number;
  clickToOpenRate?: number;
  bounceRate?: number;
  unsubscribeRate?: number;
  [key: string]: unknown;
}

export interface CampaignInAppFunnel {
  sent?: number;
  delivered?: number;
  viewed?: number;
  clicked?: number;
  dismissed?: number;
  deliveryRate?: number;
  viewRate?: number;
  clickRate?: number;
  dismissRate?: number;
  [key: string]: unknown;
}

export interface CampaignAnalytics {
  campaignId?: string;
  email?: CampaignEmailFunnel;
  inapp?: CampaignInAppFunnel;
  totals?: { messagesSent?: number };
  [key: string]: unknown;
}

export interface CampaignAnalyticsOverview {
  rangeDays?: number;
  email?: CampaignEmailFunnel;
  inapp?: CampaignInAppFunnel;
  totals?: { messagesSent?: number };
  /** Shared monthly message allowance; limit/remaining are null on unlimited tiers. */
  allowance?: {
    limitKey?: string;
    limit?: number | null;
    used?: number;
    remaining?: number | null;
    /** ISO timestamp when the monthly allowance next resets. Omitted on PAYG. */
    resetsAt?: string;
    /**
     * PAYG fields - present only when the org is pay-as-you-go. On PAYG there is
     * no monthly allowance (`limit` is null because the tier is nominally
     * unlimited); the real ceiling is the prepaid wallet, so the card shows the
     * balance and how many emails/in-app pushes it buys instead of "Unlimited".
     */
    payg?: boolean;
    /** Current prepaid balance in micro-USD (1e6 µ$ = $1). */
    walletMicroUsd?: number;
    /** Price per email / in-app push in micro-USD. */
    emailUnitMicroUsd?: number;
    inAppUnitMicroUsd?: number;
    /** How many more emails / in-app pushes the current balance can fund (shared wallet). */
    emailCapacity?: number;
    inAppCapacity?: number;
  };
  [key: string]: unknown;
}

/** One day of the org-wide campaign series (GET /campaigns/analytics/time-series). */
export interface CampaignTimeSeriesPoint {
  /** UTC day, `YYYY-MM-DD`. */
  date: string;
  /** Distinct recipients queued/sent that day. */
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
}

export type CampaignAnalyticsPeriod = "7days" | "30days" | "90days";

export interface CampaignTimeSeriesResponse {
  period: string;
  days: number;
  series: CampaignTimeSeriesPoint[];
}

/** One campaign's row in the analytics summary (GET /campaigns/analytics/summary). */
export interface CampaignSummaryRow {
  id: string;
  name: string;
  status: string;
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  /** Opened / delivered, 0-100 (2 dp). */
  openRate: number;
  /** Clicked / delivered, 0-100 (2 dp). */
  clickRate: number;
}

export interface CampaignSummaryTotals {
  campaigns: number;
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  openRate: number;
  clickRate: number;
}

/** Completion vs still-running, measured over LAUNCHED campaigns (DRAFT/ARCHIVED excluded). */
export interface CampaignStatusSplit {
  launched: number;
  completed: number;
  running: number;
  /** completed / launched, 0-100 (2 dp). */
  completionRate: number;
  /** running / launched, 0-100 (2 dp). */
  runningRate: number;
}

export interface CampaignAnalyticsSummary {
  rows: CampaignSummaryRow[];
  totals: CampaignSummaryTotals;
  status: CampaignStatusSplit;
}
