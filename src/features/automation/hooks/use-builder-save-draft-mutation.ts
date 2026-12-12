import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Dispatch, SetStateAction } from "react";
import { toast } from "sonner";

import { automationService } from "@/automation/automation.service";
import { automationListKeys } from "@/automation/automation-list.queries";
import type { BuilderGraphSnapshot } from "@/automation/types/builder-save";
import { toWireGraph } from "@/automation/utils/builder-graph";

interface UseBuilderSaveDraftMutationParams extends BuilderGraphSnapshot {
  reportGraphError: (error: unknown, fallback: string) => boolean;
  setIsSaving: Dispatch<SetStateAction<boolean>>;
}

/**
 * "Save draft" persists via the lenient draft endpoint (no publish-level
 * validation), creating the automation first when it is new. A draft is a
 * work in progress: a Send Email step whose design has not been built yet, a
 * step still missing a field. Requiring a valid flow here was a deadlock -
 * the email builder needs a saved automation to attach its design to, but the
 * automation could not be saved until that design existed. Publish still runs
 * the full validation.
 */
export function useBuilderSaveDraftMutation({
  automationId,
  isNew,
  nodes,
  edges,
  flowSettings,
  automationData,
  reportGraphError,
  setIsSaving,
}: UseBuilderSaveDraftMutationParams) {
  const queryClient = useQueryClient();

  return useMutation({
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
}
