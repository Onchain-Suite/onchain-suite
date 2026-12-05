import type { Edge, Node } from "reactflow";

import { cn, isJsonObject } from "@/lib/utils";

import type { AutomationWatchTrigger } from "@/automation/automation.service";
import { ACTION_NODE_RENDERER } from "@/automation/constants/builder";
import {
  nodeIsTrigger,
  NON_ONCHAIN_TRIGGER_TYPES,
  TRIGGER_TO_GOAL_EVENT,
} from "@/automation/utils/builder-catalog";
import { canonicalNodeType } from "@/automation/utils/builder-graph";
import {
  type BuilderIssue,
  type IssueGraphNode,
  type NodeSetupIssue,
  nodeSetupIssue,
} from "@/automation/utils/builder-issues";
import { asString } from "@/automation/utils/coerce";
import { stepKindLabel } from "@/automation/utils/step-summary";
import { nodeTriggerType } from "@/automation/utils/trigger-type";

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

/**
 * Is this node fully configured? Delegates to the shared inspector so the
 * orange dot on the canvas, the issues list, and the go-live gate can never
 * disagree - and so each reason carries the backend's own code.
 */
export function inspectNode(
  node: Pick<Node, "type" | "data">,
  outgoingEdgeCount = 0
): NodeSetupIssue | null {
  const type = node.type ?? "";
  const data = isJsonObject(node.data) ? node.data : {};
  const triggerType = nodeTriggerType({ type, data });
  const isTrigger = nodeIsTrigger(type, asString(data.triggerType));
  return nodeSetupIssue(
    {
      type: ACTION_NODE_RENDERER[type] ?? type,
      isTrigger,
      triggerType,
      data,
    },
    { outgoingEdgeCount }
  );
}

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

/** The trigger node, recognized by renderer key or canonical type. */
const findTriggerNode = (nodes: Node[]): Node | undefined =>
  nodes.find((n) =>
    nodeIsTrigger(n.type, String((n.data as { type?: string })?.type ?? ""))
  );

/**
 * The chain this flow is already on, read off its trigger node.
 *
 * The palette has no chain of its own - chain is per-node - so the only
 * honest signal is what the flow already targets. Undefined on an empty
 * canvas, which correctly disables nothing.
 */
export const flowChainOf = (nodes: Node[]): string | undefined => {
  const trigger = findTriggerNode(nodes);
  const chain = String((trigger?.data as { chain?: string })?.chain ?? "");
  return chain.length > 0 ? chain : undefined;
};

/**
 * The goal event this flow's trigger would collide with, so the goal picker
 * can warn before the user configures a rate that is always 100%.
 */
export const triggerEventTypeOf = (nodes: Node[]): string | undefined => {
  const trigger = findTriggerNode(nodes);
  if (!trigger) return undefined;
  const key =
    String((trigger.data as { type?: string })?.type ?? "") || trigger.type;
  return TRIGGER_TO_GOAL_EVENT[key ?? ""];
};

/** How many steps are triggers. */
export const countTriggers = (nodes: Node[]): number =>
  nodes.filter((n) =>
    nodeIsTrigger(
      n.type,
      isJsonObject(n.data) ? asString(n.data.triggerType) : ""
    )
  ).length;

/**
 * Does the flow send email? A send-email step needs a verified sending domain,
 * or it can't deliver to Gmail/Outlook.
 */
export const hasEmailNode = (nodes: Node[]): boolean =>
  nodes.some((n) => {
    const t = isJsonObject(n.data) ? asString(n.data.nodeType) : "";
    return (
      n.type === "email" ||
      t === "send_email" ||
      (isJsonObject(n.data) && asString(n.data.actionType) === "send_email")
    );
  });

/**
 * Onchain triggers fire off enriched wallet activity, which needs a saved
 * contract; the nudge shows only when such a trigger is in the flow.
 */
export const hasOnchainTriggerNode = (nodes: Node[]): boolean =>
  nodes.some((n) => {
    if (n.type !== "trigger") return false;
    const triggerType = nodeTriggerType(n);
    return (
      triggerType.length > 0 &&
      triggerType !== "trigger" &&
      !NON_ONCHAIN_TRIGGER_TYPES.has(triggerType) &&
      // The DeFi trigger reads a pool address of its own, not a saved
      // project contract, so the "save a contract" nudge does not apply.
      triggerType !== "defi_health_factor"
    );
  });

export interface EmailNodeIds {
  campaignIds: string[];
  designIds: string[];
}

/** The campaign / design ids the Send Email steps point at. */
export const collectEmailNodeIds = (nodes: Node[]): EmailNodeIds => {
  const campaignIds: string[] = [];
  const designIds: string[] = [];
  for (const n of nodes) {
    if (!isJsonObject(n.data)) continue;
    const campaignId = asString(n.data.campaignId);
    const designId = asString(n.data.designId);
    if (campaignId) campaignIds.push(campaignId);
    if (designId) designIds.push(designId);
  }
  return { campaignIds, designIds };
};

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

/** The worst severity per node id (an error beats a warning). */
export const buildIssuesByNodeId = (
  issues: BuilderIssue[]
): Map<string, BuilderIssue["severity"]> => {
  const map = new Map<string, BuilderIssue["severity"]>();
  for (const issue of issues) {
    if (!issue.nodeId) continue;
    if (issue.severity === "error" || !map.has(issue.nodeId)) {
      map.set(issue.nodeId, issue.severity);
    }
  }
  return map;
};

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
 * Classify a catalog `type` as a trigger or action and resolve its ReactFlow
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

export interface CanvasNodeContext {
  edges: Edge[];
  issuesByNodeId: Map<string, BuilderIssue["severity"]>;
  watchTriggers: AutomationWatchTrigger[];
  /** False while the subscription read is unavailable. */
  subscriptionsKnown: boolean;
}

/**
 * Paint the offending steps on the canvas itself: a red ring for anything
 * blocking, amber for a warning. Each node also gets `needsSetup` /
 * `setupHint` from the SAME inspection the issues list uses, so its orange dot
 * is on exactly when a setting is still missing, plus its live subscription
 * state.
 */
export const decorateCanvasNodes = (
  displayNodes: Node[],
  {
    edges,
    issuesByNodeId,
    watchTriggers,
    subscriptionsKnown,
  }: CanvasNodeContext
): Node[] => {
  const outgoing = new Map<string, number>();
  for (const edge of edges) {
    outgoing.set(edge.source, (outgoing.get(edge.source) ?? 0) + 1);
  }
  const watchByNode = new Map<string, AutomationWatchTrigger>();
  for (const trigger of watchTriggers) {
    if (trigger?.nodeId) watchByNode.set(trigger.nodeId, trigger);
  }
  return displayNodes.map((n) => {
    const setup = inspectNode(n, outgoing.get(n.id) ?? 0);
    const severity = issuesByNodeId.get(n.id);
    const watch = watchByNode.get(n.id);
    return {
      ...n,
      data: {
        ...n.data,
        needsSetup: setup !== null,
        setupHint: setup?.message ?? "",
        // Undefined (not false) while the read is unavailable: "we don't
        // know" must never render as "dead".
        watchLive: subscriptionsKnown ? (watch?.live ?? undefined) : undefined,
        watchLastEventAt: watch?.lastEventAt ?? null,
      },
      className: severity
        ? cn(
            n.className,
            "rounded-lg ring-2 ring-offset-2 ring-offset-background",
            severity === "error" ? "ring-error/70" : "ring-warning/70"
          )
        : n.className,
    };
  });
};
