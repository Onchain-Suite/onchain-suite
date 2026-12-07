import type { BuilderIssue } from "./builder-issues-types";

/**
 * Server issues win over local guesses for the same step: the backend knows
 * exactly what it rejected, and showing both reads as two separate problems.
 */
export const mergeIssues = (
  local: BuilderIssue[],
  server: BuilderIssue[]
): BuilderIssue[] => {
  const serverNodeIds = new Set(
    server.map((issue) => issue.nodeId).filter(Boolean) as string[]
  );
  const hasServerGraphIssue = server.some((issue) => !issue.nodeId);
  const kept = local.filter((issue) =>
    issue.nodeId
      ? !serverNodeIds.has(issue.nodeId)
      : !(hasServerGraphIssue && issue.severity === "error")
  );
  const all = [...server, ...kept];
  // Errors first, then warnings; stable within each group.
  return [
    ...all.filter((issue) => issue.severity === "error"),
    ...all.filter((issue) => issue.severity === "warning"),
  ];
};

/** A one-line summary for the toast, e.g. "Send email - needs a subject". */
export const summarizeIssues = (issues: BuilderIssue[], max = 2): string => {
  const errors = issues.filter((issue) => issue.severity === "error");
  const shown = errors.slice(0, max).map((issue) => issue.message);
  const more = errors.length - shown.length;
  return `${shown.join("; ")}${more > 0 ? ` (+${more} more)` : ""}`;
};
