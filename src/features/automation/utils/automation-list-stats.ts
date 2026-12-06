import type {
  AutomationsCountsResponse,
  AutomationsMetricsResponse,
} from "../contracts";
import { asNullableNumber } from "./coerce";
import type { Automation } from "@/automation/types";

export interface AutomationListStats {
  active: number;
  entries: number;
  conversions: number;
  /** Unknown (null, or absent on an older backend) shows "-", never $0. */
  revenue: number | null;
}

export interface AutomationTabCounts {
  active: number;
  drafts: number;
  templates: number;
}

const num = (v: unknown): number | undefined =>
  typeof v === "number" ? v : undefined;

/** Header stats: the org-wide metrics, falling back to the visible rows for `active`. */
export const buildListStats = (
  metrics: Partial<AutomationsMetricsResponse> | undefined,
  visible: Automation[]
): AutomationListStats => ({
  active:
    num(metrics?.active) ?? visible.filter((a) => a.status === "active").length,
  entries: num(metrics?.entries) ?? 0,
  conversions: num(metrics?.conversions) ?? 0,
  revenue: asNullableNumber(metrics?.revenue),
});

interface TabCountFallbacks {
  drafts: number;
  savedTemplates: number;
  protocolTemplates: number;
}

/** Tab badges: server counts when sent, else what is already on screen. */
export const buildTabCounts = (
  counts: Partial<AutomationsCountsResponse> | undefined,
  stats: AutomationListStats,
  fallbacks: TabCountFallbacks
): AutomationTabCounts => ({
  active: num(counts?.active) ?? stats.active,
  drafts: num(counts?.drafts) ?? fallbacks.drafts,
  templates:
    (num(counts?.templates) ?? fallbacks.savedTemplates) +
    fallbacks.protocolTemplates,
});

/** At least one page, even for an empty or nonsensical total. */
export const pageCountFor = (total: number | undefined, limit: number) =>
  Math.max(1, Math.ceil(Math.max(0, total ?? 0) / limit));
