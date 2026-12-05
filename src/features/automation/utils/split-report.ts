import { isJsonObject } from "@/lib/utils";

import type {
  SplitRecommendation,
  SplitRecommendationStatus,
  SplitReport,
  SplitVariantReport,
  SplitWinnerMetric,
} from "@/automation/contracts";
import { asNumber, asString } from "@/automation/utils/coerce";

/*
 * The A/B split section of the journey report: `splits[]` on
 * `GET /automations/:id/stats` read into typed reports, and each report's
 * recommendation said in plain words. Pure, so every status is tested
 * without rendering.
 */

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

export const WINNER_METRIC_LABEL: Record<SplitWinnerMetric, string> = {
  clicks: "clicks",
  goal_conversions: "goal conversions",
};

const percent = (confidence: number): string =>
  `${Math.round(confidence * 100)}%`;

/**
 * The variants that can win: still in the graph and, on clicks, not the
 * control (a holdout gets no email, so it has no clicks to compare).
 */
const candidates = (report: SplitReport): SplitVariantReport[] =>
  report.variants.filter(
    (v) =>
      v.inGraph && !(report.recommendation.metric === "clicks" && v.isControl)
  );

/** The recommendation in one plain sentence, from the reader's side. */
export const describeRecommendation = (report: SplitReport): string => {
  const { recommendation: r } = report;
  const metric = WINNER_METRIC_LABEL[r.metric];
  switch (r.status) {
    case "winner":
      return `${r.winner ?? "One version"} is winning on ${metric} (${percent(r.rule.confidence)} confidence)`;
    case "insufficient_data": {
      const short = candidates(report).some(
        (v) => v.entries < r.rule.minEntriesPerVariant
      );
      return short
        ? `Not enough data yet: needs ${r.rule.minEntriesPerVariant.toLocaleString()} contacts per version`
        : `Not enough data yet: the leading version needs at least ${r.rule.minSuccesses.toLocaleString()} ${metric}`;
    }
    case "no_clear_winner":
      return "No clear winner yet";
    case "not_applicable":
      return "Nothing to compare yet: a winner needs at least two versions";
  }
};

/** Which metric decides, and whether someone picked it or it defaulted. */
export const describeWinnerMetric = (report: SplitReport): string => {
  const metric = WINNER_METRIC_LABEL[report.winnerMetric];
  if (report.winnerMetricSource === "configured") {
    return `The winner is picked by ${metric}, as set on the split step.`;
  }
  return report.winnerMetric === "goal_conversions"
    ? `The winner is picked by ${metric}, the default for a journey with a goal.`
    : `The winner is picked by ${metric}, the default for a journey without a goal.`;
};

const GENERIC_SPLIT_LABELS = new Set(["", "split", "a/b split", "ab split"]);

interface SplitNodeRef {
  id: string;
  data?: unknown;
}

/**
 * A heading per reported split: "A/B split: Subject line test" when the step
 * has a label of its own, or "A/B split" (numbered when there are several).
 */
export const splitTitles = (
  nodes: readonly SplitNodeRef[],
  reports: readonly SplitReport[]
): Map<string, string> => {
  const labels = new Map(
    nodes.map((n) => [
      n.id,
      isJsonObject(n.data) ? asString(n.data.label).trim() : "",
    ])
  );
  const out = new Map<string, string>();
  reports.forEach((r, i) => {
    const label = labels.get(r.nodeId) ?? "";
    const base = reports.length > 1 ? `A/B split ${i + 1}` : "A/B split";
    out.set(
      r.nodeId,
      GENERIC_SPLIT_LABELS.has(label.toLowerCase())
        ? base
        : `A/B split: ${label}`
    );
  });
  return out;
};

export interface WinnerMetricOption {
  value: "" | SplitWinnerMetric;
  label: string;
}

/** The "Pick the winner by" choices. Opens are never offered. */
export const winnerMetricOptions = (hasGoal: boolean): WinnerMetricOption[] => [
  {
    value: "",
    label: hasGoal
      ? "Goal conversions (default with a goal)"
      : "Clicks (default without a goal)",
  },
  { value: "goal_conversions", label: "Goal conversions" },
  { value: "clicks", label: "Clicks" },
];

/** The select's value for a node's stored `winnerMetric`. */
export const winnerMetricChoice = (stored: unknown): "" | SplitWinnerMetric =>
  readWinnerMetric(stored) ?? "";

/**
 * The node-data patch for a choice. The default is written as no value at
 * all, so the backend keeps choosing by whether the journey has a goal.
 */
export const winnerMetricPatch = (
  choice: string
): { winnerMetric: SplitWinnerMetric | undefined } => ({
  winnerMetric: readWinnerMetric(choice) ?? undefined,
});
