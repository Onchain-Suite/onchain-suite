"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import type { Edge, Node } from "reactflow";
import { toast } from "sonner";

import { automationService } from "@/automation/automation.service";
import { automationListKeys } from "@/automation/automation-list.queries";
import { AUTOSAVE_DELAY_MS } from "@/automation/constants/builder";
import type { BuilderPresend } from "@/automation/hooks/use-builder-presend";
import type { AutomationData } from "@/automation/utils";
import { toWireGraph } from "@/automation/utils/builder-graph";
import type { BuilderIssue } from "@/automation/utils/builder-issues";
import { parseValidationIssues } from "@/automation/utils/server-issues";
import { isPresendStopped } from "@/presend";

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
  const { presendGate, presendSteps } = presend;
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

  const saveMutation = useMutation({
    mutationFn: async () => {
      const name =
        typeof automationData.name === "string"
          ? automationData.name.trim()
          : "";
      if (name.length === 0) throw new Error("Automation name is required");

      if (isNew) {
        const created = await automationService.createAutomation({
          name,
          description: automationData.description ?? "",
          builder: toWireGraph({ nodes, edges }),
        });
        const createdId = created.automationId;
        if (createdId) {
          await automationService.saveBuilder(createdId, {
            ...toWireGraph({ nodes, edges }),
            settings: flowSettings,
          });
        }
        return { createdId };
      }

      await automationService.updateAutomation(automationId, {
        name,
        description: automationData.description ?? "",
      });
      // On a LIVE automation a changed Send Email step is re-checked before it
      // is saved; on anything else the gate never triggers and this is a plain
      // save.
      const builder = await presendGate.run({
        action: "save",
        steps: presendSteps,
        attempt: (ack) =>
          automationService.saveBuilder(automationId, {
            ...toWireGraph({ nodes, edges }),
            settings: flowSettings,
            ...(ack ? { acknowledgedWarnings: ack } : {}),
          }),
      });
      return { createdId: null as string | null, builder };
    },
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({
        queryKey: automationListKeys.all(),
      });
      setIsSaving(false);
      if ("builder" in res && res.builder) {
        hydrateBuilderState(res.builder);
      }
      if (res.createdId) {
        window.location.href = `/automations/${res.createdId}`;
      }
    },
    onError: (err) => {
      setIsSaving(false);
      if (isPresendStopped(err)) {
        // Nothing reached the live automation. The edit survives only in the
        // draft autosave, so say that rather than leaving "saved" implied.
        toast.info(
          "Not saved to the live automation. Your edit is kept as a draft."
        );
        return;
      }
      reportGraphError(err, "Failed to save");
    },
  });

  // "Save draft" persists via the lenient draft endpoint (no publish-level
  // validation), creating the automation first when it is new. A draft is a
  // work in progress: a Send Email step whose design has not been built yet, a
  // step still missing a field. Requiring a valid flow here was a deadlock -
  // the email builder needs a saved automation to attach its design to, but the
  // automation could not be saved until that design existed. Publish still runs
  // the full validation.
  const saveDraftMutation = useMutation({
    mutationFn: async () => {
      const name =
        (typeof automationData.name === "string"
          ? automationData.name.trim()
          : "") || "Untitled automation";
      const graph = {
        ...toWireGraph({ nodes, edges }),
        settings: flowSettings,
      };
      if (isNew) {
        const created = await automationService.createAutomation({
          name,
          description: automationData.description ?? "",
          builder: toWireGraph({ nodes, edges }),
        });
        const createdId = created.automationId;
        if (!createdId) throw new Error("Could not create the automation.");
        // Create does not seed the draft graph getBuilder reads back, so write
        // it explicitly - this is the lenient store the deadlock needed.
        await automationService.saveBuilderDraft(createdId, graph);
        return { createdId };
      }
      await automationService.updateAutomation(automationId, {
        name,
        description: automationData.description ?? "",
      });
      await automationService.saveBuilderDraft(automationId, graph);
      return { createdId: null as string | null };
    },
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({
        queryKey: automationListKeys.all(),
      });
      setIsSaving(false);
      if (res.createdId) {
        window.location.href = `/automations/${res.createdId}`;
        return;
      }
      toast.success("Draft saved.");
    },
    onError: (err) => {
      setIsSaving(false);
      reportGraphError(err, "Failed to save draft");
    },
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

  const draftSaveMutation = useMutation({
    mutationFn: async () => {
      if (isNew) return;
      // Include flow-level settings (conversion goal, re-entry, frequency cap).
      // Omitting them let the 1s autosave overwrite draftGraph.settings with {},
      // silently wiping a goal the user had just set - it survived only a full
      // save/publish, so it "saved for some automations" and not others.
      await automationService.saveBuilderDraft(automationId, {
        ...toWireGraph({ nodes, edges }),
        settings: flowSettings,
      });
    },
  });

  useEffect(() => {
    if (isNew) return;
    // flowSettings is a dependency so setting a goal (which changes no node or
    // edge) still triggers the autosave - without it the goal was never saved.
    const t = window.setTimeout(() => {
      draftSaveMutation.mutate();
    }, AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [automationId, draftSaveMutation, edges, flowSettings, isNew, nodes]);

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
