"use client";

import type { ConditionIssue } from "@/features/automation/utils/conditions/condition-issues";

/**
 * The backend's verdict on one row (or a whole condition), said where the
 * row is. Errors block a save; warnings never do, and read as such.
 */
export function ConditionIssueList({
  issues,
}: {
  issues: readonly ConditionIssue[] | undefined;
}) {
  if (!issues || issues.length === 0) return null;
  return (
    <>
      {issues.map((issue) => (
        <p
          key={`${issue.severity}-${issue.code}-${issue.path}-${issue.message}`}
          className={issue.severity === "error" ? "abp-error" : "abp-warn"}
          role={issue.severity === "error" ? "alert" : undefined}
        >
          {issue.message}
        </p>
      ))}
    </>
  );
}
