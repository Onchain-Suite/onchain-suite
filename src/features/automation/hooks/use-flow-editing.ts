"use client";

import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useMemo,
} from "react";
import { toast } from "sonner";

import { isJsonObject } from "@/lib/utils";

import { automationService } from "@/automation/automation.service";
import type { WaitMode } from "@/automation/contracts";
import type { Edge, Node } from "@/automation/types/flow-graph";
import { nodeIsTrigger } from "@/automation/utils/builder-catalog";
import type { MenuCatalogItem } from "@/automation/utils/builder-menus";
import { makeEdge, resolveNodeShape } from "@/automation/utils/builder-nodes";
import { asString } from "@/automation/utils/coerce";
import { writeWaitMode } from "@/automation/utils/data-steps/wait-config";
import {
  insertStep,
  moveStep,
  nudgeStep,
  removeStep,
  setWaitMode,
} from "@/automation/utils/flow-edit";
import {
  buildFlowTree,
  canUnsplit,
  MAX_TRIGGERS,
  type Slot,
} from "@/automation/utils/flow-tree";
import { stepKindLabel } from "@/automation/utils/step-summary";

interface UseFlowEditingParams {
  nodes: Node[];
  edges: Edge[];
  setNodes: Dispatch<SetStateAction<Node[]>>;
  setEdges: Dispatch<SetStateAction<Edge[]>>;
  setSelectedNode: Dispatch<SetStateAction<string | null>>;
  flowSettings: Record<string, unknown>;
  setFlowSettings: Dispatch<SetStateAction<Record<string, unknown>>>;
  isNew: boolean;
  triggerCatalog: MenuCatalogItem[];
  actionCatalog: MenuCatalogItem[];
}

/**
 * Structural edits to the flow: adding, moving, nudging, swapping and removing
 * steps and triggers. The shape math lives in `utils/flow-edit.ts`; this wires
 * it to the builder's state.
 */
export function useFlowEditing({
  nodes,
  edges,
  setNodes,
  setEdges,
  setSelectedNode,
  flowSettings,
  setFlowSettings,
  isNew,
  triggerCatalog,
  actionCatalog,
}: UseFlowEditingParams) {
  /* Whether each trigger has its own first steps (persisted with the graph's
     settings, so it survives a reload). */
  const splitEntries = flowSettings.splitEntries === true;

  /* The flow as the canvas draws it, read off the nodes and edges. */
  const flowTree = useMemo(
    () =>
      buildFlowTree(
        nodes,
        edges,
        (n) =>
          nodeIsTrigger(
            n.type,
            isJsonObject(n.data) ? asString(n.data.triggerType) : ""
          ),
        splitEntries
      ),
    [nodes, edges, splitEntries]
  );

  const resolveShape = useCallback(
    (type: string, label: string) =>
      resolveNodeShape(
        type,
        label,
        triggerCatalog.some((t) => t.type === type)
      ),
    [triggerCatalog]
  );

  /** A new step's node, with its backend schema fetched once it exists. */
  const createNode = (type: string): Node => {
    const label =
      [...triggerCatalog, ...actionCatalog].find((c) => c.type === type)
        ?.label ?? stepKindLabel(type);
    const { rendererType, data } = resolveShape(type, label);
    const node: Node = {
      id: `${type}-${Date.now()}`,
      type: rendererType,
      // Kept for the stored graph; the canvas lays steps out itself.
      position: { x: 0, y: nodes.length * 160 },
      data,
    };
    if (!isNew) {
      (rendererType === "trigger"
        ? automationService.getTriggerSchema(type)
        : automationService.getActionSchema(type)
      )
        .then((schema) =>
          setNodes((nds) =>
            nds.map((n) =>
              n.id === node.id
                ? {
                    ...n,
                    data: { ...(n.data as Record<string, unknown>), schema },
                  }
                : n
            )
          )
        )
        .catch(() => undefined);
    }
    return node;
  };

  /** Swaps a trigger for another kind in place, keeping where it leads. */
  const changeTriggerType = (id: string, type: string) => {
    const label =
      triggerCatalog.find((t) => t.type === type)?.label ?? stepKindLabel(type);
    const { rendererType, data } = resolveShape(type, label);
    setNodes((nds) =>
      nds.map((n) => (n.id === id ? { ...n, type: rendererType, data } : n))
    );
  };

  /** A trigger (way in), wired into the step the flow already starts with, so
   *  every trigger is OR-joined: a wallet enters when any one of them fires. */
  const addTrigger = (type: string) => {
    if (flowTree.roots.length >= MAX_TRIGGERS) {
      toast.error(`A flow can start from up to ${MAX_TRIGGERS} triggers.`);
      return;
    }
    const node = createNode(type);
    // The step the flow starts with: the first step on the path, or (a flow
    // loaded without its trigger) the first step nothing else leads into.
    const first =
      flowTree.path.steps[0]?.item.id ??
      flowTree.detached.find((id) => !edges.some((e) => e.target === id));
    setNodes((nds) => nds.concat(node));
    if (first) setEdges((eds) => eds.concat(makeEdge(node.id, first, null)));
    setSelectedNode(node.id);
  };

  /* Same vs different first steps for each trigger. Only the flag changes: the
     graph already wires every trigger into the shared first step, so turning
     split on gives each one an empty lane that merges straight back, and
     turning it off (allowed only when the lanes are empty) restores the single
     shared line. Persisted in the graph's settings. */
  const setSplitEntries = (split: boolean) => {
    if (!split && !canUnsplit(flowTree)) {
      toast.error("Empty the per-trigger steps first.");
      return;
    }
    setFlowSettings((s) => ({ ...s, splitEntries: split }));
  };

  const insertAt = (slots: Slot[], type: string) => {
    const node = createNode(type);
    const next = insertStep({ nodes, edges }, node, slots, makeEdge);
    setNodes(next.nodes);
    setEdges(next.edges);
    setSelectedNode(node.id);
  };

  const moveTo = (id: string, slots: Slot[]) => {
    const next = moveStep({ nodes, edges }, id, slots, makeEdge);
    setNodes(next.nodes);
    setEdges(next.edges);
  };

  const nudge = (id: string, dir: -1 | 1) => {
    const next = nudgeStep({ nodes, edges }, id, dir, flowTree, makeEdge);
    setNodes(next.nodes);
    setEdges(next.edges);
  };

  /* A wait that waits for an event forks into "did it" / "didn't happen in
     time"; back to a fixed time only once the second path is empty. */
  const switchWaitMode = (id: string, mode: WaitMode) => {
    const next = setWaitMode(
      { nodes, edges },
      id,
      mode,
      flowTree,
      makeEdge,
      writeWaitMode(mode)
    );
    if (!next) {
      toast.error("Remove the steps on the Didn't happen in time path first.");
      return;
    }
    setNodes(next.nodes);
    setEdges(next.edges);
  };

  /* Removing closes the gap; a branch takes its paths with it. */
  const removeNode = (id: string) => {
    const next = removeStep({ nodes, edges }, id, flowTree);
    setNodes(next.nodes);
    setEdges(next.edges);
    setSelectedNode(null);
  };

  return {
    flowTree,
    changeTriggerType,
    addTrigger,
    setSplitEntries,
    insertAt,
    moveTo,
    nudge,
    switchWaitMode,
    removeNode,
  };
}

export type FlowEditing = ReturnType<typeof useFlowEditing>;
