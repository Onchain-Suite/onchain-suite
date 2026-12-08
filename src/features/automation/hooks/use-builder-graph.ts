"use client";

import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useMemo,
  useState,
} from "react";

import type { Edge, Node } from "@/automation/types/flow-graph";
import {
  type AutomationData,
  getAutomationData,
  getInitialEdges,
  getInitialNodes,
} from "@/automation/utils";
import {
  buildGraphKey,
  labelForNodeId,
} from "@/automation/utils/builder-nodes";

export interface BuilderGraph {
  nodes: Node[];
  setNodes: Dispatch<SetStateAction<Node[]>>;
  edges: Edge[];
  setEdges: Dispatch<SetStateAction<Edge[]>>;
  selectedNode: string | null;
  setSelectedNode: Dispatch<SetStateAction<string | null>>;
  /** Flow-level guardrail settings (re-entry policy, frequency cap) persisted
   *  in the graph's `settings` and read by the runtime. */
  flowSettings: Record<string, unknown>;
  setFlowSettings: Dispatch<SetStateAction<Record<string, unknown>>>;
  automationData: AutomationData;
  setAutomationData: Dispatch<SetStateAction<AutomationData>>;
  /** Identity of the graph, so a backend verdict can be marked stale. */
  graphKey: string;
  labelForNode: (nodeId: string) => string;
  focusNode: (nodeId: string) => void;
}

/** The canvas graph and what is selected on it. */
export function useBuilderGraph(automationId: string): BuilderGraph {
  const [nodes, setNodes] = useState<Node[]>(() =>
    getInitialNodes(automationId)
  );
  const [edges, setEdges] = useState<Edge[]>(() =>
    getInitialEdges(automationId)
  );
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [flowSettings, setFlowSettings] = useState<Record<string, unknown>>({});
  const [automationData, setAutomationData] = useState(
    getAutomationData(automationId)
  );

  const graphKey = useMemo(() => buildGraphKey(nodes, edges), [edges, nodes]);

  const labelForNode = useCallback(
    (nodeId: string) => labelForNodeId(nodes, nodeId),
    [nodes]
  );

  // Select a step from the issue list and bring it into view, so "Fix" lands
  // the user on the exact field that's wrong.
  const focusNode = useCallback((nodeId: string) => {
    setSelectedNode(nodeId);
    requestAnimationFrame(() => {
      document
        .querySelector(`[data-node="${CSS.escape(nodeId)}"]`)
        ?.scrollIntoView({
          block: "center",
          inline: "center",
          behavior: "smooth",
        });
    });
  }, []);

  return {
    nodes,
    setNodes,
    edges,
    setEdges,
    selectedNode,
    setSelectedNode,
    flowSettings,
    setFlowSettings,
    automationData,
    setAutomationData,
    graphKey,
    labelForNode,
    focusNode,
  };
}
