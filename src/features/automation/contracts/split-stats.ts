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
