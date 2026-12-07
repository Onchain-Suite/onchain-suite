import { isJsonObject } from "@/lib/utils";

import type {
  SplitRecommendation,
  SplitRecommendationStatus,
  SplitReport,
  SplitVariantReport,
  SplitWinnerMetric,
} from "@/automation/contracts";
import { asNumber, asString } from "@/automation/utils/coerce";

const STATUSES: readonly SplitRecommendationStatus[] = [
  "winner",
  "no_clear_winner",
  "insufficient_data",
  "not_applicable",
];

/** Backend defaults (`src/automations/API.md`, "The winner rule"). */
const DEFAULT_RULE = {
  minEntriesPerVariant: 100,
  minSuccesses: 10,
  confidence: 0.95,
};

export const readWinnerMetric = (v: unknown): SplitWinnerMetric | null =>
  v === "clicks" || v === "goal_conversions" ? v : null;

const readVariant = (raw: unknown): SplitVariantReport | null => {
  if (!isJsonObject(raw)) return null;
  const variant = asString(raw.variant);
  if (!variant) return null;
  return {
    variant,
    isControl: raw.isControl === true,
    // Only an explicit false greys a variant out.
    inGraph: raw.inGraph !== false,
    entries: asNumber(raw.entries),
    clicks: asNumber(raw.clicks),
    clickRate: asNumber(raw.clickRate),
    goalConversions: asNumber(raw.goalConversions),
    conversionRate: asNumber(raw.conversionRate),
  };
};

const readRecommendation = (
  raw: unknown,
  metric: SplitWinnerMetric
): SplitRecommendation => {
  const r = isJsonObject(raw) ? raw : {};
  const rule = isJsonObject(r.rule) ? r.rule : {};
  const status = STATUSES.find((s) => s === r.status) ?? "not_applicable";
  const winner = asString(r.winner);
  return {
    metric: readWinnerMetric(r.metric) ?? metric,
    status,
    winner: status === "winner" && winner ? winner : null,
    z: typeof r.z === "number" && Number.isFinite(r.z) ? r.z : null,
    reason: asString(r.reason),
    rule: {
      minEntriesPerVariant:
        asNumber(rule.minEntriesPerVariant) ||
        DEFAULT_RULE.minEntriesPerVariant,
      minSuccesses: asNumber(rule.minSuccesses) || DEFAULT_RULE.minSuccesses,
      confidence: asNumber(rule.confidence) || DEFAULT_RULE.confidence,
    },
  };
};

/** `splits` from the stats payload; `[]` when absent (an older backend). */
export const readSplitReports = (raw: unknown): SplitReport[] => {
  if (!Array.isArray(raw)) return [];
  const out: SplitReport[] = [];
  for (const item of raw) {
    if (!isJsonObject(item)) continue;
    const nodeId = asString(item.nodeId);
    if (!nodeId) continue;
    const winnerMetric = readWinnerMetric(item.winnerMetric) ?? "clicks";
    out.push({
      nodeId,
      winnerMetric,
      winnerMetricSource:
        item.winnerMetricSource === "configured" ? "configured" : "default",
      variants: Array.isArray(item.variants)
        ? item.variants
            .map(readVariant)
            .filter((v): v is SplitVariantReport => v !== null)
        : [],
      recommendation: readRecommendation(item.recommendation, winnerMetric),
    });
  }
  return out;
};
