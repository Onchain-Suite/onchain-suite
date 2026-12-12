import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Dispatch, SetStateAction } from "react";
import { toast } from "sonner";

import { automationService } from "@/automation/automation.service";
import { automationListKeys } from "@/automation/automation-list.queries";
import type { BuilderPresend } from "@/automation/hooks/use-builder-presend";
import type { BuilderGraphSnapshot } from "@/automation/types/builder-save";
import { toWireGraph } from "@/automation/utils/builder-graph";
import { isPresendStopped } from "@/presend";

interface UseBuilderSaveMutationParams extends BuilderGraphSnapshot {
  presend: BuilderPresend;
  hydrateBuilderState: (payload: unknown) => void;
  reportGraphError: (error: unknown, fallback: string) => boolean;
  setIsSaving: Dispatch<SetStateAction<boolean>>;
}

/** The explicit save: strict name check, create-or-update, pre-send gate. */
export function useBuilderSaveMutation({
  automationId,
  isNew,
  nodes,
  edges,
  flowSettings,
  automationData,
  presend,
  hydrateBuilderState,
  reportGraphError,
  setIsSaving,
}: UseBuilderSaveMutationParams) {
  const queryClient = useQueryClient();
  const { presendGate, presendSteps } = presend;

  return useMutation({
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
}
