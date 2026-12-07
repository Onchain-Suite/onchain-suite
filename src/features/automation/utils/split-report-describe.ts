import type {
  SplitReport,
  SplitVariantReport,
  SplitWinnerMetric,
} from "@/automation/contracts";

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
