import type { BuilderIssue } from "@/automation/utils/builder-issues";
import {
  type ConditionIssue,
  pathUnder,
} from "@/automation/utils/conditions/condition-issues";
import { toConditionIssue } from "@/automation/utils/data-steps/step-issues";

/* ------------------------------------------------------------------ */
/* Issues                                                              */
/* ------------------------------------------------------------------ */

export interface BranchPathIssues {
  /** About the path's condition, relative to it (for `ConditionEditor`). */
  condition: ConditionIssue[];
  /** About where it goes (`BRANCH_TARGET_MISSING`). */
  target: ConditionIssue[];
  /** About the path as a whole. */
  path: ConditionIssue[];
}

export interface BranchIssues {
  /** Index i holds the issues of path i (`data.branches[i]`). */
  byPath: BranchPathIssues[];
  /** About the branch itself. */
  node: ConditionIssue[];
}

const emptyPathIssues = (): BranchPathIssues => ({
  condition: [],
  target: [],
  path: [],
});

/** A branch's server issues, placed on the path and row they name. */
export const branchIssuesOf = (
  issues: readonly BuilderIssue[]
): BranchIssues => {
  const out: BranchIssues = { byPath: [], node: [] };
  for (const issue of issues) {
    if (issue.source !== "server") continue;
    const rest = issue.path
      ? (pathUnder(issue.path, "data.branches") ??
        pathUnder(issue.path, "data.rules"))
      : null;
    const match = rest ? /^\[(\d+)\](?:\.(.*))?$/.exec(rest) : null;
    if (!match) {
      out.node.push(toConditionIssue(issue, issue.path ?? ""));
      continue;
    }
    const slot = (out.byPath[Number(match[1])] ??= emptyPathIssues());
    const inner = match[2] ?? "";
    const inCondition = pathUnder(inner, "condition");
    if (inCondition !== null) {
      slot.condition.push(toConditionIssue(issue, inCondition));
    } else if (pathUnder(inner, "target") !== null) {
      slot.target.push(toConditionIssue(issue, ""));
    } else {
      slot.path.push(toConditionIssue(issue, inner));
    }
  }
  return out;
};
