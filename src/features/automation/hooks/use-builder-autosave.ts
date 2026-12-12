import { useMutation } from "@tanstack/react-query";
import { useEffect } from "react";

import { automationService } from "@/automation/automation.service";
import { AUTOSAVE_DELAY_MS } from "@/automation/constants/builder";
import type { BuilderGraphSnapshot } from "@/automation/types/builder-save";
import { toWireGraph } from "@/automation/utils/builder-graph";

/** The 1s debounced draft autosave of nodes, edges and flow settings. */
export function useBuilderAutosave({
  automationId,
  isNew,
  nodes,
  edges,
  flowSettings,
}: BuilderGraphSnapshot) {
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

  return draftSaveMutation;
}
