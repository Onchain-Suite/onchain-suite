import {
  hasConditionPaths,
  readBranchPaths,
} from "@/automation/utils/data-steps/branch-rules-read";

/* ------------------------------------------------------------------ */
/* Summary and setup                                                   */
/* ------------------------------------------------------------------ */

/** One line for the node, or "" when the branch has no contact conditions. */
export const conditionBranchSummary = (
  data: Record<string, unknown>
): string => {
  if (!hasConditionPaths(data)) return "";
  const paths = readBranchPaths(data);
  const labels = paths
    .map((p, i) => (p.kind === "condition" ? p.label || `Path ${i + 1}` : ""))
    .filter(Boolean);
  return `${labels.join(", ")}, or everyone else`;
};

/** What a contact-condition branch still needs before it can publish. */
export const branchSetupIssue = (
  data: Record<string, unknown>
): { code: string; message: string } | null => {
  const empty = readBranchPaths(data).findIndex(
    (p) => p.kind === "condition" && p.condition === null
  );
  return empty >= 0
    ? {
        code: "BRANCH_CONDITION_MISSING",
        message: `Path ${empty + 1} has no rule yet`,
      }
    : null;
};
