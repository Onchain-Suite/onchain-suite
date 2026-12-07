import type {
  BranchHandle,
  FlowEdgeLike,
  FlowNodeLike,
} from "@/automation/utils/flow-tree-types";

export const BRANCH_HANDLES: BranchHandle[] = ["yes", "no"];

/** A wait-until-event's two outcomes, matched first. */
export const WAIT_HANDLES: BranchHandle[] = ["matched", "timeout"];

/** How many OR-joined triggers one automation may have (mirrors the 2.7 cap). */
export const MAX_TRIGGERS = 3;

/** A wait that parks until an event, with a timeout path of its own. */
export const isUntilEventWait = (n: FlowNodeLike | undefined): boolean =>
  n?.type === "wait" &&
  typeof n.data === "object" &&
  n.data !== null &&
  (n.data as { mode?: unknown }).mode === "until_event";

/**
 * The paths a step forks into, or null for a step with one way on. An If /
 * else forks into Yes and No; a wait-until-event into "did it" and "didn't
 * happen in time". Both are drawn the same way: side by side, joined back up.
 */
export const forkHandles = (
  n: FlowNodeLike | undefined
): BranchHandle[] | null => {
  if (n?.type === "branch") return BRANCH_HANDLES;
  if (isUntilEventWait(n)) return WAIT_HANDLES;
  return null;
};

/**
 * The backend reads a wait's timeout path off the edge's `label`
 * (`timeout`, `timed_out` or `else`, any case); every other edge is matched.
 */
export const isTimeoutEdge = (e: FlowEdgeLike): boolean => {
  if (e.sourceHandle === "timeout") return true;
  const label = typeof e.label === "string" ? e.label.trim().toLowerCase() : "";
  return label === "timeout" || label === "timed_out" || label === "else";
};

/** Which path an edge out of a fork belongs to, when it says. */
const edgeHandle = (
  e: FlowEdgeLike,
  handles: BranchHandle[]
): BranchHandle | null => {
  if (handles === WAIT_HANDLES) {
    if (isTimeoutEdge(e)) return "timeout";
    return e.sourceHandle === "matched" ? "matched" : null;
  }
  return e.sourceHandle === "yes" || e.sourceHandle === "no"
    ? e.sourceHandle
    : null;
};

/** A fork's edge per path. Unlabelled edges fill whichever path is still
 *  free; out of a wait, an unlabelled edge is always "matched", as the
 *  runtime reads it. */
export function branchEdges(
  edges: FlowEdgeLike[],
  handles: BranchHandle[]
): Partial<Record<BranchHandle, FlowEdgeLike>> {
  const out: Partial<Record<BranchHandle, FlowEdgeLike>> = {};
  const loose: FlowEdgeLike[] = [];
  for (const e of edges) {
    const handle = edgeHandle(e, handles);
    if (handle && !out[handle]) out[handle] = e;
    else if (!handle) loose.push(e);
  }
  for (const e of loose) {
    const free =
      handles === WAIT_HANDLES
        ? out.matched
          ? undefined
          : "matched"
        : handles.find((h) => !out[h]);
    if (free) out[free] = e;
  }
  return out;
}

/**
 * Where each of a fork's paths leads first: the node its edge points at, by
 * handle. Read the same way the canvas reads them, so "the Yes path" in a
 * panel is the Yes path on screen.
 */
export function forkTargets(
  node: FlowNodeLike,
  edges: readonly FlowEdgeLike[]
): Partial<Record<BranchHandle, string>> {
  const handles = forkHandles(node);
  if (!handles) return {};
  const picked = branchEdges(
    edges.filter((e) => e.source === node.id),
    handles
  );
  const out: Partial<Record<BranchHandle, string>> = {};
  for (const h of handles) {
    const target = picked[h]?.target;
    if (target) out[h] = target;
  }
  return out;
}
