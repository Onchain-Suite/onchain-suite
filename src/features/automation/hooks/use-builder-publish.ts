"use client";

import { type Dispatch, type SetStateAction, useState } from "react";
import { toast } from "sonner";

import type { BuilderPresend } from "@/automation/hooks/use-builder-presend";
import type { BuilderSave } from "@/automation/hooks/use-builder-save";
import { usePublishMutation } from "@/automation/hooks/use-publish-mutation";
import { useStatusToggleMutation } from "@/automation/hooks/use-status-toggle-mutation";
import type { Refetchable } from "@/automation/types/builder-save";
import type { AutomationData } from "@/automation/utils";
import {
  type BuilderIssue,
  summarizeIssues,
} from "@/automation/utils/builder-issues";
import {
  isBuilderInvalidError,
  parseBuilderErrorIssues,
} from "@/automation/utils/server-issues";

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
  const { statusPresendCoveredRef } = presend;
  // Guard before an automation goes live and starts enrolling contacts.
  const [showActivateConfirm, setShowActivateConfirm] = useState(false);

  const publishMutation = usePublishMutation({
    automationId,
    presend,
    detailQuery,
    watchesQuery,
    setWatchIssues,
    reportGraphError,
  });

  const statusToggleMutation = useStatusToggleMutation({
    automationId,
    isNew,
    presend,
    watchesQuery,
    setAutomationData,
    setWatchIssues,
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
