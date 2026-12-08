"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";

import { automationService } from "@/automation/automation.service";
import { automationListKeys } from "@/automation/automation-list.queries";
import { useBuilderAutosave } from "@/automation/hooks/use-builder-autosave";
import type { BuilderPresend } from "@/automation/hooks/use-builder-presend";
import { useBuilderSaveDraftMutation } from "@/automation/hooks/use-builder-save-draft-mutation";
import { useBuilderSaveMutation } from "@/automation/hooks/use-builder-save-mutation";
import type { BuilderGraphSnapshot } from "@/automation/types/builder-save";
import type { Edge, Node } from "@/automation/types/flow-graph";
import type { AutomationData } from "@/automation/utils";
import { toWireGraph } from "@/automation/utils/builder-graph";
import type { BuilderIssue } from "@/automation/utils/builder-issues";
import { parseValidationIssues } from "@/automation/utils/server-issues";

interface UseBuilderSaveParams {
  automationId: string;
  isNew: boolean;
  nodes: Node[];
  edges: Edge[];
  flowSettings: Record<string, unknown>;
  automationData: AutomationData;
  presend: BuilderPresend;
  hydrateBuilderState: (payload: unknown) => void;
  recordServerIssues: (parsed: BuilderIssue[]) => BuilderIssue[];
  reportGraphError: (error: unknown, fallback: string) => boolean;
}

/**
 * Persisting the graph: the validation pass, the explicit save and the lenient
 * draft save, the 1s autosave, and persisting the name on blur.
 */
export function useBuilderSave({
  automationId,
  isNew,
  nodes,
  edges,
  flowSettings,
  automationData,
  presend,
  hydrateBuilderState,
  recordServerIssues,
  reportGraphError,
}: UseBuilderSaveParams) {
  const queryClient = useQueryClient();
  const snapshot: BuilderGraphSnapshot = {
    automationId,
    isNew,
    nodes,
    edges,
    flowSettings,
    automationData,
  };
  const [isSaving, setIsSaving] = useState(false);

  const validateMutation = useMutation({
    mutationFn: async () => {
      if (isNew) return { errors: [], warnings: [] };
      return automationService.validateBuilder(
        automationId,
        toWireGraph({ nodes, edges })
      );
    },
  });

  const saveMutation = useBuilderSaveMutation({
    ...snapshot,
    presend,
    hydrateBuilderState,
    reportGraphError,
    setIsSaving,
  });

  const saveDraftMutation = useBuilderSaveDraftMutation({
    ...snapshot,
    reportGraphError,
    setIsSaving,
  });

  // Persist the automation NAME the moment the user finishes editing it (blur /
  // Enter), like the campaign editor. The builder autosave below only saves
  // nodes/edges, so without this the title would revert unless the user hit the
  // explicit Save. New (uncreated) automations get their name on first Save.
  const persistName = () => {
    if (isNew) return;
    const next =
      typeof automationData.name === "string" ? automationData.name.trim() : "";
    if (next.length === 0) return;
    automationService
      .updateAutomation(automationId, {
        name: next,
        description: automationData.description ?? "",
      })
      .then(() =>
        queryClient.invalidateQueries({ queryKey: automationListKeys.all() })
      )
      .catch(() => undefined);
  };

  const draftSaveMutation = useBuilderAutosave(snapshot);

  /**
   * Run the backend validation pass and publish the verdict into the issues
   * panel. Fired by the header's "Check flow" button and before every save, so
   * the user can ask "what's wrong with this?" without having to save first.
   */
  const runValidation = useCallback(async (): Promise<BuilderIssue[]> => {
    const validation = await validateMutation.mutateAsync();
    const parsed = parseValidationIssues(validation);
    recordServerIssues(parsed);
    return parsed;
  }, [recordServerIssues, validateMutation]);

  // Saving a draft never blocks on validation: a draft is allowed to be
  // incomplete, and the backend draft endpoint stores it as-is. Publish is
  // where the flow is validated before it can go live.
  const handleSave = async () => {
    setIsSaving(true);
    saveDraftMutation.mutate();
  };

  return {
    isSaving,
    setIsSaving,
    validateMutation,
    saveMutation,
    draftSaveMutation,
    persistName,
    runValidation,
    handleSave,
  };
}

export type BuilderSave = ReturnType<typeof useBuilderSave>;
