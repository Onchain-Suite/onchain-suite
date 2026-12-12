import { isJsonObject } from "@/lib/utils";

import {
  hasConditionPaths,
  isConditionRule,
  rawRules,
  ruleTarget,
  text,
} from "@/automation/utils/data-steps/branch-rules-read";
import { type FlowEdgeLike, forkTargets } from "@/automation/utils/flow-tree";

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
