"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type Dispatch, type SetStateAction, useState } from "react";
import { toast } from "sonner";

import { automationService } from "@/automation/automation.service";
import { automationListKeys } from "@/automation/automation-list.queries";
import type { BuilderPresend } from "@/automation/hooks/use-builder-presend";
import type { BuilderSave } from "@/automation/hooks/use-builder-save";
import type { AutomationData } from "@/automation/utils";
import {
  type BuilderIssue,
  summarizeIssues,
} from "@/automation/utils/builder-issues";
import {
  isBuilderInvalidError,
  parseBuilderErrorIssues,
  parseWatchesSkipped,
} from "@/automation/utils/server-issues";
import { describeSkippedWatches } from "@/automation/utils/trigger-test-outcome";
import { isPresendStopped, requestErrorMessage } from "@/presend";

interface Refetchable {
  refetch: () => Promise<unknown>;
}

interface UseBuilderPublishParams {
  automationId: string;
  isNew: boolean;
  automationData: AutomationData;
  setAutomationData: Dispatch<SetStateAction<AutomationData>>;
  errorIssues: BuilderIssue[];
  presend: BuilderPresend;
  detailQuery: Refetchable;
  watchesQuery: Refetchable;
  setWatchIssues: Dispatch<SetStateAction<BuilderIssue[]>>;
  reportGraphError: (error: unknown, fallback: string) => boolean;
  runValidation: () => Promise<BuilderIssue[]>;
  saveMutation: BuilderSave["saveMutation"];
  setIsSaving: Dispatch<SetStateAction<boolean>>;
}

/**
 * Going live: the publish (validate, save, promote the draft), turning an
 * automation on or pausing it, and the "Check flow" pass. Each is gated by the
 * pre-send review where the backend gates it.
 */
export function useBuilderPublish({
  automationId,
  isNew,
  automationData,
  setAutomationData,
  errorIssues,
  presend,
  detailQuery,
  watchesQuery,
  setWatchIssues,
  reportGraphError,
  runValidation,
  saveMutation,
  setIsSaving,
}: UseBuilderPublishParams) {
  const queryClient = useQueryClient();
  const { presendGate, presendSteps, statusPresendCoveredRef } = presend;
  // Guard before an automation goes live and starts enrolling contacts.
  const [showActivateConfirm, setShowActivateConfirm] = useState(false);

  const publishMutation = useMutation({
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

  const statusToggleMutation = useMutation({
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

  const handleCheckFlow = async () => {
    try {
      const parsed = await runValidation();
      const blocking = parsed.filter((issue) => issue.severity === "error");
      if (blocking.length === 0 && errorIssues.length === 0) {
        toast.success("No issues - this flow is ready to go live.");
        return;
      }
      toast.error(
        `${blocking.length || errorIssues.length} ${
          (blocking.length || errorIssues.length) === 1 ? "issue" : "issues"
        } to fix - ${summarizeIssues(
          blocking.length > 0 ? parsed : errorIssues
        )}`
      );
    } catch (err) {
      reportGraphError(err, "Couldn't check this flow");
    }
  };

  // Explicit publish: validate, persist the current draft, then promote it to
  // the live (published) version the runtime actually matches against. Needed
  // because an ACTIVE automation's later draft edits don't go live until it's
  // re-published - flipping the Active toggle doesn't re-publish an already-on
  // flow, which silently leaves the live trigger stale.
  const handlePublish = async () => {
    setIsSaving(true);
    let parsed: BuilderIssue[] = [];
    try {
      parsed = await runValidation();
    } catch (err) {
      if (
        isBuilderInvalidError(err) ||
        parseBuilderErrorIssues(err).length > 0
      ) {
        setIsSaving(false);
        reportGraphError(err, "Failed to publish");
        return;
      }
    }
    const blocking = parsed.filter((issue) => issue.severity === "error");
    if (blocking.length > 0) {
      setIsSaving(false);
      toast.error(`Can't publish yet - ${summarizeIssues(parsed)}`);
      return;
    }
    try {
      // Save the latest canvas first - publish promotes the server's draft.
      await saveMutation.mutateAsync();
      await publishMutation.mutateAsync();
      toast.success("Published. The live automation now runs these changes.");
    } catch (err) {
      reportGraphError(err, "Failed to publish");
    } finally {
      setIsSaving(false);
    }
  };

  // Turn a ready draft/paused automation on. Drafts publish first, then flip to
  // active; paused ones activate directly. Fired from the confirm dialog.
  const activateAutomation = () => {
    const finish = () => setShowActivateConfirm(false);
    if (automationData.status === "draft") {
      publishMutation.mutate(undefined, {
        onSuccess: () => {
          statusPresendCoveredRef.current = true;
          statusToggleMutation.mutate("active", {
            onSuccess: finish,
            onError: finish,
          });
        },
        onError: finish,
      });
    } else {
      statusToggleMutation.mutate("active", {
        onSuccess: finish,
        onError: finish,
      });
    }
  };

  return {
    publishMutation,
    statusToggleMutation,
    showActivateConfirm,
    setShowActivateConfirm,
    handleCheckFlow,
    handlePublish,
    activateAutomation,
  };
}

export type BuilderPublish = ReturnType<typeof useBuilderPublish>;
