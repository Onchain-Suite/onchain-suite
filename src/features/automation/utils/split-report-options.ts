import { isJsonObject } from "@/lib/utils";

import type { SplitReport, SplitWinnerMetric } from "@/automation/contracts";
import { asString } from "@/automation/utils/coerce";
import { readWinnerMetric } from "@/automation/utils/split-report-read";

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
