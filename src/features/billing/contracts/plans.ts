export type BillingPeriod = "month" | "current";

export type BillingPlanName = "Growth" | "Pro" | "Enterprise";

export interface BillingOverview {
  plan?: BillingPlan;
  usage?: BillingUsageSummary;
  limits?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface BillingUsageSummary {
  [key: string]: unknown;
}

export interface BillingUsageItem {
  key: string;
  used: number;
  limit?: number;
  unit?: string;
  [key: string]: unknown;
}

export interface BillingUsage {
  period?: BillingPeriod;
  items?: BillingUsageItem[];
  [key: string]: unknown;
}

export interface BillingPlan {
  name?: string;
  /** Catalog slug (e.g. "launch", "growth") when the backend provides one. */
  slug?: string;
  status?: string;
  description?: string;
  price?: string | number;
  interval?: "month" | "year" | string;
  features?: unknown;
  [key: string]: unknown;
}

export interface BillingPlansResponse {
  plans?: BillingPlan[];
  [key: string]: unknown;
}

/** One priced line from `GET /billing/plan-usage/:org/cost`. */
export interface PricedUsageLine {
  meter: string;
  label: string;
  used: number;
  unit: string;
  unitCostUsd: number;
  costUsd: number;
}

/** Response of `GET /billing/plan-usage/:organizationId/cost`: usage → cost. */
export interface PricedUsageResponse {
  organizationId: string;
  organizationName?: string;
  plan: { key: string; label: string };
  period: string;
  lines: PricedUsageLine[];
  enrichment: {
    walletsEnriched: number;
    estCreditsUsed: number;
    estCostUsd: number;
    note: string;
  };
  usageCostUsd: number;
  planPriceUsd: number;
  totalUsd: number;
}
