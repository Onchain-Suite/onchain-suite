import { isJsonObject } from "@/lib/utils";

import type {
  ConditionNode,
  FieldOp,
} from "@/features/automation/contracts/conditions";
import type { BuilderIssue } from "@/features/automation/utils/builder-issues";
import {
  type ConditionIssue,
  pathUnder,
} from "@/features/automation/utils/conditions/condition-issues";
import { toConditionIssue } from "@/features/automation/utils/data-steps/step-issues";
import {
  type FlowEdgeLike,
  forkTargets,
} from "@/features/automation/utils/flow-forks";

/*
 * An If / else's paths as the panel edits them, and their wire shape
 * (`data.branches[] = { label?, condition, target }` plus `defaultTarget`).
 *
 * The canvas draws a branch as two paths, Yes and No. A path's `target` in
 * the panel is "" when it follows the Yes path (and `defaultTarget` "" when
 * everyone else follows No), and is only resolved to a node id at the wire
 * boundary. Storing the first step's id instead would go stale the moment a
 * step is added at the top of the path: the contact would skip it.
 *
 * Rules saved before contact conditions (`{ field, operator, value }`) read
 * a flat key on the entry context, with quirks the runtime keeps on purpose.
 * They are shown read-only, with a Convert action, and saved untouched.
 */

export interface ConditionPath {
  id: string;
  kind: "condition";
  label: string;
  /** Null until the first rule is added. */
  condition: ConditionNode | null;
  /** A node id, or "" for the Yes path. */
  target: string;
}

export interface LegacyPath {
  id: string;
  kind: "legacy";
  field: string;
  operator: string;
  value: unknown;
  target: string;
}

export type BranchPath = ConditionPath | LegacyPath;

const text = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

let sequence = 0;
const nextPathId = (): string => {
  sequence += 1;
  return `path-${Date.now().toString(36)}-${sequence}`;
};

const ruleTarget = (r: Record<string, unknown>): string =>
  text(r.target) || text(r.targetNodeId) || text(r.to) || text(r.nodeId);

/** A rule with an object `condition` is a contact-condition rule; a legacy
 *  rule may carry `condition` too, but as a string naming its field. */
const isConditionRule = (r: Record<string, unknown>): boolean =>
  "condition" in r && (r.condition === null || isJsonObject(r.condition));

/** The rule list a branch carries: `branches` (builder) else `rules`. */
const rawRules = (data: Record<string, unknown>): Record<string, unknown>[] => {
  const list = Array.isArray(data.branches)
    ? data.branches
    : Array.isArray(data.rules)
      ? data.rules
      : [];
  return list.map((r) => (isJsonObject(r) ? r : {}));
};

/** A branch's paths, in the order they are checked. */
export const readBranchPaths = (data: Record<string, unknown>): BranchPath[] =>
  rawRules(data).map((r, i): BranchPath => {
    const id = text(r.id) || text(r.ruleId) || `rule-${i}`;
    if (isConditionRule(r)) {
      return {
        id,
        kind: "condition",
        label: text(r.label),
        condition: isJsonObject(r.condition)
          ? (r.condition as unknown as ConditionNode)
          : null,
        target: ruleTarget(r),
      };
    }
    return {
      id,
      kind: "legacy",
      field: text(r.field ?? r.key ?? r.attribute ?? r.path ?? r.condition),
      operator: text(r.operator ?? r.op ?? r.comparator) || "eq",
      value: r.value,
      target: ruleTarget(r),
    };
  });

export const hasConditionPaths = (data: Record<string, unknown>): boolean =>
  rawRules(data).some(isConditionRule);

/** A new path: one empty rule of the kind the workspace can use. */
export const newConditionPath = (withFields: boolean): ConditionPath => ({
  id: nextPathId(),
  kind: "condition",
  label: "",
  condition: withFields
    ? { kind: "field", key: "", op: "eq" }
    : { kind: "event", event: "", op: "happened", since: "entry" },
  target: "",
});

const wirePath = (p: BranchPath): Record<string, unknown> => {
  if (p.kind === "legacy") {
    return {
      id: p.id,
      field: p.field,
      operator: p.operator,
      value: p.value,
      target: p.target,
    };
  }
  return {
    id: p.id,
    ...(p.label.trim() ? { label: p.label.trim() } : {}),
    condition: p.condition,
    target: p.target,
  };
};

/**
 * What the node stores for its paths. With any contact-condition path, only
 * `branches` is written: the backend reads `rules` AND `branches`, so a copy
 * in both would check (and validate) every path twice. A branch with only
 * legacy rules keeps writing both keys, exactly as it always has.
 */
export const writeBranchPaths = (
  paths: readonly BranchPath[]
): Record<string, unknown> => {
  const branches = paths.map(wirePath);
  return paths.some((p) => p.kind === "condition")
    ? { branches, rules: undefined }
    : { branches, rules: branches };
};

const LEGACY_OPS: Record<string, FieldOp> = {
  eq: "eq",
  neq: "neq",
  gte: "gte",
  lte: "lte",
  contains: "contains",
  exists: "exists",
};

/**
 * A legacy rule as a contact condition on the field of the same name. Not a
 * no-op: the old rule read the entry's context, the new one reads the
 * contact's stored field, which is the point of converting.
 */
export const convertLegacyPath = (p: LegacyPath): ConditionPath => {
  const op = LEGACY_OPS[p.operator.toLowerCase()] ?? "eq";
  const raw =
    p.value === undefined || p.value === null ? "" : String(p.value).trim();
  const n = Number(raw);
  const value = raw === "" ? undefined : Number.isFinite(n) ? n : raw;
  return {
    id: p.id,
    kind: "condition",
    label: "",
    condition:
      op === "exists" || value === undefined
        ? { kind: "field", key: p.field, op }
        : { kind: "field", key: p.field, op, value },
    target: p.target,
  };
};

/* ------------------------------------------------------------------ */
/* Targets at the wire boundary                                        */
/* ------------------------------------------------------------------ */

interface LooseNode {
  id?: unknown;
  type?: unknown;
  data?: unknown;
}
interface LooseEdge {
  id?: unknown;
  source?: unknown;
  target?: unknown;
  sourceHandle?: unknown;
  label?: unknown;
}

const asFlowEdges = (edges: readonly LooseEdge[]): FlowEdgeLike[] =>
  edges.map((e, i) => ({
    id: text(e.id) || `edge-${i}`,
    source: text(e.source),
    target: text(e.target),
    sourceHandle: text(e.sourceHandle) || null,
    label: e.label,
  }));

/** Rewrite the targets of every contact-condition branch with `map`. */
const mapBranchTargets = <N extends LooseNode>(
  nodes: N[],
  edges: readonly LooseEdge[],
  map: (
    target: string,
    path: "yes" | "no",
    paths: Partial<Record<string, string>>
  ) => string
): N[] => {
  const flowEdges = asFlowEdges(edges);
  return nodes.map((node) => {
    const data = isJsonObject(node.data) ? node.data : null;
    if (text(node.type) !== "branch" || !data || !hasConditionPaths(data)) {
      return node;
    }
    const paths = forkTargets(
      { id: text(node.id), type: "branch", data },
      flowEdges
    );
    const rules = rawRules(data).map((r) =>
      isConditionRule(r)
        ? { ...r, target: map(ruleTarget(r), "yes", paths) }
        : r
    );
    const fallback = map(text(data.defaultTarget), "no", paths);
    // Rewrite the list the rules were read from, never add a second copy.
    const key = Array.isArray(data.branches) ? "branches" : "rules";
    return {
      ...node,
      data: { ...data, [key]: rules, defaultTarget: fallback || undefined },
    };
  });
};

/**
 * Canvas → wire: a path that follows Yes routes to the Yes path's first
 * step, and everyone else to the No path's. The runtime routes by node id
 * and ignores the canvas handles, and with no `defaultTarget` it sends
 * everyone down whichever edge happens to be first.
 */
export const fillBranchTargets = <N extends LooseNode>(
  nodes: N[],
  edges: readonly LooseEdge[]
): N[] =>
  mapBranchTargets(nodes, edges, (target, path, paths) =>
    target === "" ? (paths[path] ?? "") : target
  );

/**
 * Wire → canvas: a target that IS the Yes (or No) path's first step reads
 * as "the Yes path" again, so a step added at the top of that path later is
 * not skipped.
 */
export const releaseBranchTargets = <N extends LooseNode>(
  nodes: N[],
  edges: readonly LooseEdge[]
): N[] =>
  mapBranchTargets(nodes, edges, (target, path, paths) =>
    target !== "" && target === paths[path] ? "" : target
  );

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
