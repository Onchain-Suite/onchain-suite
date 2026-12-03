"use client";

import { SplitReportCard } from "./split-report-card";
import type { SplitReport } from "@/features/automation/contracts/stats";

/**
 * The A/B section of the journey report: one card per split step. Renders
 * nothing without a split, or on a backend that does not report splits yet.
 */
export function SplitReports({
  reports,
  titles,
  hasGoal,
}: {
  reports: SplitReport[];
  /** A name per split node id, e.g. the step's label. */
  titles: ReadonlyMap<string, string>;
  hasGoal: boolean;
}) {
  if (reports.length === 0) return null;
  return (
    <div className="space-y-6">
      {reports.map((report) => (
        <SplitReportCard
          key={report.nodeId}
          report={report}
          hasGoal={hasGoal}
          title={titles.get(report.nodeId) ?? "A/B split"}
        />
      ))}
    </div>
  );
}
