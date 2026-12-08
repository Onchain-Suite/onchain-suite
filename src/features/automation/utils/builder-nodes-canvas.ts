import { cn, isJsonObject } from "@/lib/utils";

import type { AutomationWatchTrigger } from "@/automation/automation.service";
import { ACTION_NODE_RENDERER } from "@/automation/constants/builder";
import type { Edge, Node } from "@/automation/types/flow-graph";
import { nodeIsTrigger } from "@/automation/utils/builder-catalog-triggers";
import {
  type BuilderIssue,
  type NodeSetupIssue,
  nodeSetupIssue,
} from "@/automation/utils/builder-issues";
import { asString } from "@/automation/utils/coerce";
import { nodeTriggerType } from "@/automation/utils/trigger-type";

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
