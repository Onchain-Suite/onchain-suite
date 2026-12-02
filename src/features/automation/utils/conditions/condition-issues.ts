import type {
  BuilderIssue,
  BuilderIssueSeverity,
} from "@/features/automation/utils/builder-issues";

/*
 * Goal and exit-rule issues carry a `path` instead of a `nodeId`
 * (`settings.goal.condition.all[1].value`, `settings.exitRules[2]`). This maps
 * them onto what the panel draws: the goal, one exit rule, and inside either,
 * the row the path points at.
 */

/** An issue with its path relative to the condition it belongs to. */
export interface ConditionIssue {
  severity: BuilderIssueSeverity;
  code: string;
  message: string;
  /** `""` is the condition as a whole; `any[1].value` points into a row. */
  path: string;
}

const GOAL_PATH = "settings.goal";
const GOAL_CONDITION_PATH = "settings.goal.condition";
const EXIT_RULES_PATH = "settings.exitRules";

/**
 * The rest of `path` after `prefix`, or null when it is not under it. The
 * boundary matters: `all[10].value` is not under `all[1]`.
 */
export const pathUnder = (path: string, prefix: string): string | null => {
  if (prefix === "") return path;
  if (path === prefix) return "";
  if (path.startsWith(`${prefix}.`)) return path.slice(prefix.length + 1);
  if (path.startsWith(`${prefix}[`)) return path.slice(prefix.length);
  return null;
};

const toConditionIssue = (
  issue: BuilderIssue,
  path: string
): ConditionIssue => ({
  severity: issue.severity,
  code: issue.code,
  message: issue.message,
  path,
});

export interface GoalIssues {
  /** About the goal's condition, relative to it. */
  condition: ConditionIssue[];
  /** About the goal itself: its window, the exit toggle, its shape. */
  goal: ConditionIssue[];
}

export const goalIssuesOf = (issues: readonly BuilderIssue[]): GoalIssues => {
  const out: GoalIssues = { condition: [], goal: [] };
  for (const issue of issues) {
    if (!issue.path) continue;
    const inCondition = pathUnder(issue.path, GOAL_CONDITION_PATH);
    if (inCondition !== null) {
      out.condition.push(toConditionIssue(issue, inCondition));
      continue;
    }
    const inGoal = pathUnder(issue.path, GOAL_PATH);
    if (inGoal !== null) out.goal.push(toConditionIssue(issue, inGoal));
  }
  return out;
};

export interface ExitRuleIssues {
  /** Index i holds the issues for `settings.exitRules[i]`, relative to it. */
  byRule: ConditionIssue[][];
  /** About the list itself (EXIT_RULES_INVALID). */
  list: ConditionIssue[];
}

export const exitRuleIssuesOf = (
  issues: readonly BuilderIssue[]
): ExitRuleIssues => {
  const out: ExitRuleIssues = { byRule: [], list: [] };
  for (const issue of issues) {
    if (!issue.path) continue;
    const rest = pathUnder(issue.path, EXIT_RULES_PATH);
    if (rest === null) continue;
    const match = /^\[(\d+)\](?:\.(.*))?$/.exec(rest);
    if (!match) {
      out.list.push(toConditionIssue(issue, rest));
      continue;
    }
    const index = Number(match[1]);
    (out.byRule[index] ??= []).push(toConditionIssue(issue, match[2] ?? ""));
  }
  return out;
};

export interface RowIssues {
  byRow: Map<string, ConditionIssue[]>;
  /** Issues no row owns, e.g. "too many rules" on the condition as a whole. */
  unassigned: ConditionIssue[];
}

/**
 * Give each issue to the row whose path is the longest prefix of it, so an
 * issue at `all[0].any[1].value` lands on the leaf, not on its sub-group.
 */
export const assignIssuesToRows = (
  issues: readonly ConditionIssue[],
  rowPaths: ReadonlyMap<string, string>
): RowIssues => {
  const byRow = new Map<string, ConditionIssue[]>();
  const unassigned: ConditionIssue[] = [];
  for (const issue of issues) {
    let owner: string | null = null;
    let ownerLength = -1;
    for (const [rowId, rowPath] of rowPaths) {
      if (pathUnder(issue.path, rowPath) === null) continue;
      if (rowPath.length > ownerLength) {
        owner = rowId;
        ownerLength = rowPath.length;
      }
    }
    if (owner === null) unassigned.push(issue);
    else byRow.set(owner, [...(byRow.get(owner) ?? []), issue]);
  }
  return { byRow, unassigned };
};
