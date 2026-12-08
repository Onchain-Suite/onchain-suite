"use client";

import { useQuery } from "@tanstack/react-query";
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useMemo,
} from "react";

import { isJsonObject } from "@/lib/utils";

import { automationService } from "@/automation/automation.service";
import { automationBuilderKeys } from "@/automation/automation-builder.queries";
import type { Node } from "@/automation/types/flow-graph";
import { patchNodeData } from "@/automation/utils/builder-nodes";
import {
  type BuilderSchemaField,
  normalizeSchemaFields,
} from "@/automation/utils/builder-schema";
import { describeSelection } from "@/automation/utils/builder-selection";

interface UseSelectedStepParams {
  nodes: Node[];
  setNodes: Dispatch<SetStateAction<Node[]>>;
  selectedNode: string | null;
}

/**
 * The step open in the settings panel: its classification, the writer for its
 * config, and its backend schema (fetched once, then stored on the node).
 */
export function useSelectedStep({
  nodes,
  setNodes,
  selectedNode,
}: UseSelectedStepParams) {
  const node = useMemo(
    () => nodes.find((n) => n.id === selectedNode) ?? null,
    [nodes, selectedNode]
  );
  const selection = useMemo(() => describeSelection(node), [node]);
  const { data, isTrigger, schemaType } = selection;

  const updateSelectedNodeData = useCallback(
    (patch: Record<string, unknown>) => {
      if (!selectedNode) return;
      setNodes((nds) => patchNodeData(nds, selectedNode, patch));
    },
    [selectedNode, setNodes]
  );

  const updateSchemaFieldValue = useCallback(
    (field: BuilderSchemaField, value: unknown) => {
      updateSelectedNodeData({ [field.key]: value });
    },
    [updateSelectedNodeData]
  );

  const schemaQuery = useQuery({
    queryKey: automationBuilderKeys.schema(node?.type, schemaType),
    queryFn: async () => {
      if (isTrigger) return automationService.getTriggerSchema(schemaType);
      return automationService.getActionSchema(schemaType);
    },
    enabled:
      Boolean(selectedNode) &&
      Boolean(schemaType) &&
      node?.type !== undefined &&
      node?.type !== "placeholder" &&
      !isJsonObject(data.schema),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });
  const schemaFields = useMemo(
    () =>
      normalizeSchemaFields(
        isJsonObject(data.schema) ? data.schema : schemaQuery.data
      ),
    [data.schema, schemaQuery.data]
  );
  // Only the essential (non-advanced) config fields are shown - the low-level
  // advanced fields (topic0, filters…) are dropped so a node's panel is the one
  // or two inputs that matter, not a wall of forms.
  const schemaEssentialFields = useMemo(
    () => schemaFields.filter((f) => !f.advanced),
    [schemaFields]
  );

  useEffect(() => {
    if (!schemaQuery.data) return;
    if (isJsonObject(data.schema)) return;
    updateSelectedNodeData({ schema: schemaQuery.data });
  }, [data.schema, schemaQuery.data, updateSelectedNodeData]);

  return {
    node,
    selection,
    updateSelectedNodeData,
    updateSchemaFieldValue,
    schemaQuery,
    schemaFields,
    schemaEssentialFields,
  };
}

export type SelectedStep = ReturnType<typeof useSelectedStep>;
