"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import type { AutomationWatchesResponse } from "@/automation/automation.service";
import { automationBuilderQueries } from "@/automation/automation-builder.queries";
import type { FlowAnalyticsNode } from "@/automation/contracts";
import type { Edge, Node } from "@/automation/types/flow-graph";
import type { BuilderIssue } from "@/automation/utils/builder-issues";
import { decorateCanvasNodes } from "@/automation/utils/builder-nodes";

type NodeFunnel = Pick<FlowAnalyticsNode, "reached" | "dropped" | "completed">;

interface UseCanvasNodesParams {
  automationId: string;
  isNew: boolean;
  nodes: Node[];
  edges: Edge[];
  issuesByNodeId: Map<string, BuilderIssue["severity"]>;
  watches: AutomationWatchesResponse | undefined;
}

/**
 * The nodes as the canvas draws them: the analytics overlay (per-node funnel,
 * live automations only, off by default), then each node's setup state, issue
 * ring and subscription state.
 */
export function useCanvasNodes({
  automationId,
  isNew,
  nodes,
  edges,
  issuesByNodeId,
  watches,
}: UseCanvasNodesParams) {
  const [showAnalytics, setShowAnalytics] = useState(false);
  const flowAnalyticsQuery = useQuery({
    ...automationBuilderQueries.flowAnalytics(automationId),
    enabled: !isNew && showAnalytics,
  });
  const nodeStatsById = useMemo(() => {
    const map = new Map<string, NodeFunnel>();
    for (const n of flowAnalyticsQuery.data?.nodes ?? []) {
      map.set(n.nodeId, {
        reached: n.reached,
        dropped: n.dropped,
        completed: n.completed,
      });
    }
    return map;
  }, [flowAnalyticsQuery.data]);

  const displayNodes = useMemo(
    () =>
      showAnalytics
        ? nodes.map((n) => ({
            ...n,
            data: { ...n.data, stats: nodeStatsById.get(n.id) ?? null },
          }))
        : nodes,
    [nodes, showAnalytics, nodeStatsById]
  );

  const canvasNodes = useMemo(
    () =>
      decorateCanvasNodes(displayNodes, {
        edges,
        issuesByNodeId,
        watchTriggers: watches?.triggers ?? [],
        subscriptionsKnown: watches?.subscriptions !== "unavailable",
      }),
    [
      displayNodes,
      edges,
      issuesByNodeId,
      watches?.subscriptions,
      watches?.triggers,
    ]
  );

  const canvasNodeMap = useMemo(
    () => new Map(canvasNodes.map((n) => [n.id, n])),
    [canvasNodes]
  );

  return {
    showAnalytics,
    setShowAnalytics,
    flowAnalyticsQuery,
    canvasNodeMap,
  };
}
