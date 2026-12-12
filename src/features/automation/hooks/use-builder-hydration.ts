"use client";

import { useQuery } from "@tanstack/react-query";
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
} from "react";

import { isJsonObject } from "@/lib/utils";

import { automationBuilderQueries } from "@/automation/automation-builder.queries";
import type { Edge, Node } from "@/automation/types/flow-graph";
import type { AutomationData } from "@/automation/utils";
import { fromWireNodes } from "@/automation/utils/builder-graph";
import type { BuilderIssue } from "@/automation/utils/builder-issues";
import { asString, pickArray } from "@/automation/utils/coerce";
import { releaseBranchTargets } from "@/automation/utils/data-steps/branch-rules";
import { parseWatchesSkipped } from "@/automation/utils/server-issues";

interface UseBuilderHydrationParams {
  automationId: string;
  isNew: boolean;
  nodes: Node[];
  selectedNode: string | null;
  setNodes: Dispatch<SetStateAction<Node[]>>;
  setEdges: Dispatch<SetStateAction<Edge[]>>;
  setSelectedNode: Dispatch<SetStateAction<string | null>>;
  setFlowSettings: Dispatch<SetStateAction<Record<string, unknown>>>;
  setAutomationData: Dispatch<SetStateAction<AutomationData>>;
  setWatchIssues: Dispatch<SetStateAction<BuilderIssue[]>>;
}

/**
 * Loads a saved automation (its record and its graph) into the builder, and
 * exposes the same hydration for a save that returns the stored graph.
 */
export function useBuilderHydration({
  automationId,
  isNew,
  nodes,
  selectedNode,
  setNodes,
  setEdges,
  setSelectedNode,
  setFlowSettings,
  setAutomationData,
  setWatchIssues,
}: UseBuilderHydrationParams) {
  const enabled =
    !isNew && typeof automationId === "string" && automationId.length > 0;

  const automationDetailQuery = useQuery({
    ...automationBuilderQueries.detail(automationId),
    enabled,
  });
  const builderQuery = useQuery({
    ...automationBuilderQueries.graph(automationId),
    enabled,
  });

  const hydrateBuilderState = useCallback(
    (payload: unknown) => {
      const record = isJsonObject(payload)
        ? (payload as Record<string, unknown>)
        : null;
      // Backend nodes carry CANONICAL types (`swap_completed`, `add_tag`);
      // the canvas keys off renderer types. Convert on the way in so cards and
      // config panels behave exactly as they do for a freshly dragged step.
      const nextNodes = releaseBranchTargets(
        fromWireNodes(pickArray(record?.nodes) as Node[]),
        pickArray(record?.edges) as Edge[]
      );
      // Force every loaded edge to the "addable" renderer so the inline "+"
      // insert affordance shows on flows loaded from a template or the backend.
      const nextEdges = (pickArray(record?.edges) as Edge[]).map((edge) => ({
        ...edge,
        type: "addable",
      }));
      setNodes(nextNodes);
      setEdges(nextEdges);
      if (record) {
        setAutomationData((prev) => ({
          ...prev,
          status: asString(record.status) || prev.status,
        }));
        if (isJsonObject(record.settings)) {
          setFlowSettings(record.settings as Record<string, unknown>);
        }
        // `watchesSkipped` rides on every builder response and is replaced
        // outright on each watch sync (including with []), so mirroring it here
        // keeps "published but not firing" visible across reloads instead of
        // only in the publish response.
        if (Array.isArray(record.watchesSkipped)) {
          setWatchIssues(parseWatchesSkipped(record));
        }
      }
      setSelectedNode(null);
    },
    [
      setAutomationData,
      setEdges,
      setFlowSettings,
      setNodes,
      setSelectedNode,
      setWatchIssues,
    ]
  );

  useEffect(() => {
    if (isNew) return;
    const detail = automationDetailQuery.data;
    if (!detail || !isJsonObject(detail)) return;
    setAutomationData((prev) => ({
      ...prev,
      id: automationId,
      name: asString(detail.name) || prev.name,
      description: asString(detail.description) || prev.description,
      status: asString(detail.status) || prev.status,
      createdAt:
        asString(detail.updatedAt ?? detail.createdAt) || prev.createdAt,
      lastTriggered: asString(detail.lastTriggered) || prev.lastTriggered,
    }));
  }, [automationDetailQuery.data, automationId, isNew, setAutomationData]);

  useEffect(() => {
    if (isNew) return;
    const payload = builderQuery.data;
    if (!payload || !isJsonObject(payload)) return;
    hydrateBuilderState(payload);
  }, [builderQuery.data, hydrateBuilderState, isNew]);

  // Drop the selection when its step is removed.
  useEffect(() => {
    if (!selectedNode) return;
    if (nodes.some((node) => node.id === selectedNode)) return;
    setSelectedNode(null);
  }, [nodes, selectedNode, setSelectedNode]);

  return { automationDetailQuery, builderQuery, hydrateBuilderState };
}
