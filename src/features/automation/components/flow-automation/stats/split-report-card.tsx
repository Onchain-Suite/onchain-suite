"use client";

import { cn } from "@/lib/utils";

import type {
  SplitReport,
  SplitVariantReport,
} from "@/features/automation/contracts/stats";
import { formatRate } from "@/features/automation/utils/format-rate";
import {
  describeRecommendation,
  describeWinnerMetric,
} from "@/features/automation/utils/split-report";

function CountCell({
  count,
  rate,
  decides,
}: {
  count: number;
  rate: number;
  decides: boolean;
}) {
  return (
    <td
      className={cn(
        "px-6 py-3 text-right tabular-nums",
        decides ? "font-medium text-foreground" : "text-muted-foreground"
      )}
    >
      {count.toLocaleString()}
      <span className="text-muted-foreground"> · {formatRate(rate)}</span>
    </td>
  );
}

function VariantRow({
  v,
  report,
  showGoal,
}: {
  v: SplitVariantReport;
  report: SplitReport;
  showGoal: boolean;
}) {
  const isWinner =
    report.recommendation.status === "winner" &&
    report.recommendation.winner === v.variant;
  return (
    <tr
      className={cn(
        "border-b border-border/50 last:border-0",
        !v.inGraph && "opacity-50"
      )}
    >
      <td className="px-6 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-foreground">{v.variant}</span>
          {v.isControl ? (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              Control
            </span>
          ) : null}
          {isWinner ? (
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              Winning
            </span>
          ) : null}
          {!v.inGraph ? (
            <span className="text-[11px] text-muted-foreground">
              Removed from the journey
            </span>
          ) : null}
        </div>
      </td>
      <td className="px-6 py-3 text-right tabular-nums text-foreground">
        {v.entries.toLocaleString()}
      </td>
      <CountCell
        count={v.clicks}
        rate={v.clickRate}
        decides={report.winnerMetric === "clicks"}
      />
      {showGoal ? (
        <CountCell
          count={v.goalConversions}
          rate={v.conversionRate}
          decides={report.winnerMetric === "goal_conversions"}
        />
      ) : null}
    </tr>
  );
}

/**
 * One A/B split step in the journey report: the recommendation in plain
 * words, then the numbers it rests on. The column that decides the winner
 * is the one drawn in full strength.
 */
export function SplitReportCard({
  report,
  title,
  hasGoal,
}: {
  report: SplitReport;
  title: string;
  hasGoal: boolean;
}) {
  const { recommendation } = report;
  const showGoal = hasGoal || report.winnerMetric === "goal_conversions";
  return (
    <div className="rounded-xl border border-border bg-card shadow-sm">
      <div className="space-y-1 border-b border-border px-6 py-4">
        <h3 className="font-semibold">{title}</h3>
        <p
          className={cn(
            "text-sm font-medium",
            recommendation.status === "winner"
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-foreground"
          )}
          title={recommendation.reason || undefined}
        >
          {describeRecommendation(report)}
        </p>
        <p className="text-xs text-muted-foreground">
          {describeWinnerMetric(report)}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-border/50 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <th className="px-6 py-3">Version</th>
              <th className="px-6 py-3 text-right">Contacts</th>
              <th className="px-6 py-3 text-right">Clicked</th>
              {showGoal ? (
                <th className="px-6 py-3 text-right">Reached the goal</th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {report.variants.length > 0 ? (
              report.variants.map((v) => (
                <VariantRow
                  key={v.variant}
                  v={v}
                  report={report}
                  showGoal={showGoal}
                />
              ))
            ) : (
              <tr>
                <td
                  colSpan={showGoal ? 4 : 3}
                  className="px-6 py-10 text-center text-sm text-muted-foreground"
                >
                  No one has reached this split yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-border/50 px-6 py-3 text-xs leading-relaxed text-muted-foreground">
        Each rate is over the contacts sent down that version. Clicks count
        email only. Traffic is never shifted to the winner automatically.
      </div>
    </div>
  );
}
