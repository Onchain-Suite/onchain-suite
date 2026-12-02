import type { BuilderIssue } from "@/features/automation/utils/builder-issues";
import {
  type ConditionIssue,
  pathUnder,
} from "@/features/automation/utils/conditions/condition-issues";

/*
 * A step's issues, placed on the field they are about. The backend names the
 * config key in `path` (`data.key`, `data.waitFor`, `data.branches[1].target`);
 * the panel draws each issue under that field instead of only in the list
 * above the canvas.
 */

/** Every issue about one step, in the order the list shows them. */
export const issuesForNode = (
  issues: readonly BuilderIssue[],
  nodeId: string | null
): BuilderIssue[] =>
  nodeId ? issues.filter((issue) => issue.nodeId === nodeId) : [];

export const toConditionIssue = (
  issue: BuilderIssue,
  path: string
): ConditionIssue => ({
  severity: issue.severity,
  code: issue.code,
  message: issue.message,
  path,
});

export interface FieldIssues {
  /** Issues by the panel field they belong to. */
  byField: Map<string, ConditionIssue[]>;
  /** Issues no field owns: shown at the top of the step's settings. */
  step: ConditionIssue[];
}

/**
 * Sort a step's issues onto its fields.
 *
 * `fieldOf` names the panel field for a config key (`seconds` and `amount`
 * are both the wait's "How long"); `codeField` is the fallback when an issue
 * has no usable path (an older backend, or a local pre-flight check). Local
 * issues are left out: they repeat what the panel already shows inline.
 */
export const sortIssuesByField = (
  issues: readonly BuilderIssue[],
  fieldOf: (key: string) => string | null,
  codeField: (code: string) => string | null = () => null
): FieldIssues => {
  const byField = new Map<string, ConditionIssue[]>();
  const step: ConditionIssue[] = [];
  for (const issue of issues) {
    if (issue.source !== "server") continue;
    const rest = issue.path ? pathUnder(issue.path, "data") : null;
    const key = rest ? (/^[A-Za-z_]+/.exec(rest)?.[0] ?? "") : "";
    const owner = (key ? fieldOf(key) : null) ?? codeField(issue.code);
    const entry = toConditionIssue(issue, rest ?? "");
    if (owner) byField.set(owner, [...(byField.get(owner) ?? []), entry]);
    else step.push(entry);
  }
  return { byField, step };
};
