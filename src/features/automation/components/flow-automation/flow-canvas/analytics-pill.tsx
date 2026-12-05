"use client";
import { ChartLineData01Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/shared/components/common/hugeicon";

const ChartBarIcon = hugeicon(ChartLineData01Icon, "ChartBarIcon");

type FlowOverall = {
  enrolled: number;
  completed: number;
  completionRate: number;
};

type AnalyticsPillProps = {
  /** Whether the per-node funnel is painted onto the canvas. */
  on: boolean;
  onToggle: () => void;
  /** Enrolled → completed for the whole flow; undefined until it loads. */
  overall: FlowOverall | undefined;
  loading: boolean;
};

/**
 * The canvas overlay that turns the analytics funnel on and, once loaded,
 * shows the flow's headline enrolled → completed numbers beside the toggle.
 */
export function AnalyticsPill({
  on,
  onToggle,
  overall,
  loading,
}: AnalyticsPillProps) {
  return (
    <div className="flex items-center gap-3 rounded-full border border-border bg-card/90 px-2 py-1.5 shadow-sm backdrop-blur">
      <button
        type="button"
        onClick={onToggle}
        className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
          on
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }`}
      >
        <ChartBarIcon className="h-3.5 w-3.5" />
        Analytics
      </button>
      {on && overall ? (
        <div className="flex items-center gap-3 pr-1.5 text-xs tabular-nums">
          <span className="text-muted-foreground">
            <span className="font-semibold text-foreground">
              {overall.enrolled.toLocaleString()}
            </span>{" "}
            enrolled
          </span>
          <span className="text-muted-foreground/50" aria-hidden="true">
            →
          </span>
          <span className="text-muted-foreground">
            <span className="font-semibold text-success">
              {overall.completed.toLocaleString()}
            </span>{" "}
            completed
          </span>
          <span className="rounded-full bg-muted px-2 py-0.5 font-medium text-foreground">
            {overall.completionRate}%
          </span>
        </div>
      ) : on && loading ? (
        <span className="pr-2 text-xs text-muted-foreground">Loading…</span>
      ) : null}
    </div>
  );
}
