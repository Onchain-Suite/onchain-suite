import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Dispatch, SetStateAction } from "react";
import { toast } from "sonner";

import { automationService } from "@/automation/automation.service";
import { automationListKeys } from "@/automation/automation-list.queries";
import type { BuilderPresend } from "@/automation/hooks/use-builder-presend";
import type { Refetchable } from "@/automation/types/builder-save";
import type { BuilderIssue } from "@/automation/utils/builder-issues";
import { parseWatchesSkipped } from "@/automation/utils/server-issues";
import { describeSkippedWatches } from "@/automation/utils/trigger-test-outcome";
import { isPresendStopped } from "@/presend";

interface UsePublishMutationParams {
  automationId: string;
  presend: BuilderPresend;
  detailQuery: Refetchable;
  watchesQuery: Refetchable;
  setWatchIssues: Dispatch<SetStateAction<BuilderIssue[]>>;
  reportGraphError: (error: unknown, fallback: string) => boolean;
}

/** Promote the draft to the live version, behind the pre-send review. */
export function usePublishMutation({
  automationId,
  presend,
  detailQuery,
  watchesQuery,
  setWatchIssues,
  reportGraphError,
}: UsePublishMutationParams) {
  const queryClient = useQueryClient();
  const { presendGate, presendSteps } = presend;

  return useMutation({
    // Publish makes the draft live, so the backend runs the pre-send check:
    // a 409 asks for the warns to be acknowledged, a 422 refuses outright.
    mutationFn: async () =>
      presendGate.run({
        action: "activate",
        // Publish checks the draft graph; look before sending so warns and
        // blocks open the review first.
        preflight: () =>
          automationService.getPresendCheck(automationId, "draft"),
        steps: presendSteps,
        attempt: (ack) =>
          automationService.publishAutomation(automationId, undefined, ack),
      }),
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({
        queryKey: automationListKeys.all(),
      });
      await detailQuery.refetch();
      // A publish can succeed while a trigger registers no watch - the
      // automation then reads ACTIVE and never fires, which is the silent
      // failure worth shouting about. `watchesSkipped` names the node.
      const skipped = parseWatchesSkipped(res);
      setWatchIssues(skipped);
      watchesQuery.refetch().catch(() => undefined);
      if (skipped.length === 0) return;
      toast.warning(describeSkippedWatches(skipped.length, "Published"));
    },
    onError: (err) => {
      // Stopped at the pre-send review: the dialog already said why, and the
      // automation is still a draft.
      if (isPresendStopped(err)) return;
      // Publish validates the draft graph server-side; on rejection the useful
      // detail rides in `errors[]`, so route it to the issues panel.
      reportGraphError(err, "Failed to publish");
    },
  });
}
