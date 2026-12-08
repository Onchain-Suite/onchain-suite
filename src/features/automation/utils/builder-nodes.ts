import { isJsonObject } from "@/lib/utils";

import { ACTION_NODE_RENDERER } from "@/automation/constants/builder";
import type { Edge, Node } from "@/automation/types/flow-graph";
import { nodeIsTrigger } from "@/automation/utils/builder-catalog-triggers";
import { canonicalNodeType } from "@/automation/utils/builder-graph";
import type { IssueGraphNode } from "@/automation/utils/builder-issues";
import { asString } from "@/automation/utils/coerce";
import { stepKindLabel } from "@/automation/utils/step-summary";
import { nodeTriggerType } from "@/automation/utils/trigger-type";

export type { CanvasNodeContext } from "@/automation/utils/builder-nodes-canvas";
export {
  buildIssuesByNodeId,
  decorateCanvasNodes,
  inspectNode,
} from "@/automation/utils/builder-nodes-canvas";
export type { EmailNodeIds } from "@/automation/utils/builder-nodes-flow";
export {
  collectEmailNodeIds,
  countTriggers,
  flowChainOf,
  hasEmailNode,
  hasOnchainTriggerNode,
  triggerEventTypeOf,
} from "@/automation/utils/builder-nodes-flow";

/** The label a step shows: its own, else its kind. */
export const nodeDisplayLabel = (node: Pick<Node, "type" | "data">): string => {
  const label = (
    isJsonObject(node.data) ? asString(node.data.label) : ""
  ).trim();
  return label !== "" ? label : stepKindLabel(node.type);
};

/** The label for a node id, or "Deleted step" when it is not on the canvas. */
export const labelForNodeId = (nodes: Node[], nodeId: string): string => {
  const node = nodes.find((n) => n.id === nodeId);
  return node ? nodeDisplayLabel(node) : "Deleted step";
};

/** An edge as the backend stores it. The canvas draws its own lines. */
export const makeEdge = (
  source: string,
  target: string,
  handle: string | null
): Edge => ({
  id: `e-${source}-${target}-${handle ?? "out"}-${Math.random().toString(36).slice(2, 8)}`,
  source,
  target,
  ...(handle ? { sourceHandle: handle } : {}),
});

/**
 * Identity of a graph, so a backend verdict is marked stale the moment a step
 * changes instead of quietly going out of date.
 */
export const buildGraphKey = (nodes: Node[], edges: Edge[]): string =>
  JSON.stringify({
    n: nodes.map((n) => [n.id, n.type, n.data]),
    e: edges.map((e) => [e.source, e.target, e.sourceHandle ?? null]),
  });

const dataOf = (node: Node): Record<string, unknown> =>
  isJsonObject(node.data) ? (node.data as Record<string, unknown>) : {};

/** The nodes in the shape the client-side pre-flight reasons about. */
export const toIssueNodes = (nodes: Node[]): IssueGraphNode[] =>
  nodes.map((n) => {
    const triggerType = isJsonObject(n.data)
      ? asString(n.data.triggerType)
      : "";
    return {
      id: n.id,
      // The inspector reasons in canonical types, not renderer keys.
      type: ACTION_NODE_RENDERER[n.type ?? ""] ?? n.type,
      label: nodeDisplayLabel(n),
      isTrigger: nodeIsTrigger(n.type, triggerType),
      triggerType: nodeTriggerType(n),
      // What the backend will actually see, and therefore what its
      // catalogs get checked against.
      wireType: canonicalNodeType(n),
      data: n.data,
    };
  });

/** Merge `patch` into one node's data, leaving every other node untouched. */
export const patchNodeData = (
  nodes: Node[],
  nodeId: string,
  patch: Record<string, unknown>
): Node[] =>
  nodes.map((node) =>
    node.id === nodeId ? { ...node, data: { ...dataOf(node), ...patch } } : node
  );

/**
 * Classify a catalog `type` as a trigger or action and resolve its renderer
 * renderer key + initial node data. (Replaces the old includes("email") /
 * === "onchain" heuristic, which misrouted every on-chain preset and
 * misclassified `email_opened` as the email action node.)
 *
 * No "Select Contract" / "Select Event" placeholder text: it made a brand-new
 * trigger read as configured and could be saved as a literal value.
 */
export const resolveNodeShape = (
  type: string,
  label: string,
  isTriggerType: boolean
) => {
  const category: "trigger" | "action" = isTriggerType ? "trigger" : "action";
  const rendererType =
    category === "trigger" ? "trigger" : (ACTION_NODE_RENDERER[type] ?? type);
  const data: Record<string, unknown> = {
    label,
    nodeType: type,
    ...(category === "trigger" ? { triggerType: type } : { actionType: type }),
  };
  return { category, rendererType, data };
};
