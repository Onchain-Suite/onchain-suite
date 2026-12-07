import { forkPaths } from "@/automation/utils/flow-edit-find";
import type { Graph, MakeEdge } from "@/automation/utils/flow-edit-types";
import { forkHandles, isTimeoutEdge } from "@/automation/utils/flow-tree-forks";
import type {
  FlowEdgeLike,
  FlowNodeLike,
  FlowTree,
} from "@/automation/utils/flow-tree-types";

/**
 * Switches a wait between a fixed time and "until an event happens".
 *
 * Into until-event, the wait forks: the line it continued along becomes the
 * "did it" path, and a "didn't happen in time" path is added beside it that
 * leads to the same next step, so both paths start empty and join back up
 * (as a new If / else does). Back to a fixed time is refused (null) while
 * the timeout path still has steps on it: they would be cut off.
 */
export function setWaitMode<N extends FlowNodeLike, E extends FlowEdgeLike>(
  g: Graph<N, E>,
  id: string,
  mode: "duration" | "until_event",
  tree: FlowTree,
  makeEdge: MakeEdge<E>,
  patch: Record<string, unknown>
): Graph<N, E> | null {
  const node = g.nodes.find((n) => n.id === id);
  if (!node) return g;
  const data =
    typeof node.data === "object" && node.data !== null ? node.data : {};
  const nodes = g.nodes.map((n) =>
    n.id === id ? { ...n, data: { ...data, ...patch } } : n
  );
  const wasFork = forkHandles(node) !== null;
  const out = g.edges.filter((e) => e.source === id);

  if (mode === "until_event") {
    if (wasFork) return { nodes, edges: g.edges };
    const [first] = out;
    if (!first) return { nodes, edges: g.edges };
    const edges = g.edges.map((e) =>
      e.id === first.id ? { ...e, sourceHandle: "matched" } : e
    );
    edges.push(makeEdge(id, first.target, "timeout"));
    return { nodes, edges };
  }

  if (!wasFork) return { nodes, edges: g.edges };
  const timeoutPath = forkPaths(tree, id)?.timeout;
  if (timeoutPath && timeoutPath.steps.length > 0) return null;
  // The timeout edges go; whatever was matched carries on as the one line.
  const edges = g.edges
    .filter((e) => e.source !== id || !isTimeoutEdge(e))
    .map((e) =>
      e.source === id && e.sourceHandle === "matched"
        ? { ...e, sourceHandle: undefined }
        : e
    );
  return { nodes, edges };
}
