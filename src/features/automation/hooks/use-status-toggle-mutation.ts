import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Dispatch, SetStateAction } from "react";
import { toast } from "sonner";

import { automationService } from "@/automation/automation.service";
import { automationListKeys } from "@/automation/automation-list.queries";
import type { BuilderPresend } from "@/automation/hooks/use-builder-presend";
import type { Refetchable } from "@/automation/types/builder-save";
import type { AutomationData } from "@/automation/utils";
import type { BuilderIssue } from "@/automation/utils/builder-issues";
import { parseWatchesSkipped } from "@/automation/utils/server-issues";
import { describeSkippedWatches } from "@/automation/utils/trigger-test-outcome";
import { isPresendStopped, requestErrorMessage } from "@/presend";

interface UseStatusToggleMutationParams {
  automationId: string;
  isNew: boolean;
  presend: BuilderPresend;
  watchesQuery: Refetchable;
  setAutomationData: Dispatch<SetStateAction<AutomationData>>;
  setWatchIssues: Dispatch<SetStateAction<BuilderIssue[]>>;
}

/** Turn an automation on or pause it; turning on is gated like a publish. */
export function useStatusToggleMutation({
  automationId,
  isNew,
  presend,
  watchesQuery,
  setAutomationData,
  setWatchIssues,
}: UseStatusToggleMutationParams) {
  const queryClient = useQueryClient();
  const { presendGate, presendSteps, statusPresendCoveredRef } = presend;

  return useMutation({
    mutationFn: async (nextStatus: "active" | "paused") => {
      if (isNew || !automationId) {
        throw new Error("Save the automation before activating it.");
      }
      if (nextStatus !== "active") {
        return automationService.updateAutomationStatus(automationId, {
          status: nextStatus,
        });
      }
      // Turning it on is gated by the pre-send check like a publish, on the
      // SAVED graph (what the status route checks). Skip the look when a
      // publish just reviewed the same content.
      const covered = statusPresendCoveredRef.current;
      statusPresendCoveredRef.current = false;
      return presendGate.run({
        action: "activate",
        ...(covered
          ? {}
          : {
              preflight: () =>
                automationService.getPresendCheck(automationId, "saved"),
            }),
        steps: presendSteps,
        attempt: (ack) =>
          automationService.updateAutomationStatus(automationId, {
            status: nextStatus,
            ...(ack ? { acknowledgedWarnings: ack } : {}),
          }),
      });
    },
    onError: (err) => {
      // Status stays as it was: onSuccess is the only place it flips.
      if (isPresendStopped(err)) return;
      toast.error(requestErrorMessage(err, "Failed to update status"));
    },
    onSuccess: (res, nextStatus) => {
      setAutomationData((prev) => ({ ...prev, status: nextStatus }));
      queryClient.invalidateQueries({ queryKey: automationListKeys.all() });
      // Un-pausing re-runs the same watch sync a publish does and can skip the
      // same triggers, so ACTIVE-but-not-live is a real outcome here too. Any
      // other status releases the watches and returns an empty array.
      const skipped = parseWatchesSkipped(res);
      setWatchIssues(skipped);
      if (nextStatus === "active") {
        watchesQuery.refetch().catch(() => undefined);
        if (skipped.length > 0) {
          toast.warning(describeSkippedWatches(skipped.length, "Turned on"));
        }
      }
    },
  });
}
