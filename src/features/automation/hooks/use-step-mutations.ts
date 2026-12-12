"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { audienceKeys, audienceQueries, audienceService } from "@/audience";
import { automationService } from "@/automation/automation.service";
import type { Node } from "@/automation/types/flow-graph";
import type { StepSelection } from "@/automation/utils/builder-selection";
import { runtimeTriggerTypeFor } from "@/automation/utils/builder-selection";
import { asNumber, asString } from "@/automation/utils/coerce";
import {
  describeHealthFactorRun,
  describeTestTriggerOutcome,
} from "@/automation/utils/trigger-test-outcome";

const PREVIEW_EMAIL = "preview@onchainsuite.com";
const PREVIEW_WALLET = "0x000000000000000000000000000000000000dEaD";

interface UseStepMutationsParams {
  automationId: string;
  isNew: boolean;
  selectedNode: string | null;
  node: Node | null;
  selection: StepSelection;
  updateSelectedNodeData: (patch: Record<string, unknown>) => void;
  reportGraphError: (error: unknown, fallback: string) => boolean;
}

const showOutcome = (tone: "success" | "info" | "warning", message: string) => {
  if (tone === "warning") toast.warning(message);
  else if (tone === "info") toast.info(message);
  else toast.success(message);
};

/**
 * The step panel's server actions: create a tag / list inline, send a
 * synthetic test event through a trigger, and run the DeFi health-factor
 * check on demand.
 */
export function useStepMutations({
  automationId,
  isNew,
  selectedNode,
  node,
  selection,
  updateSelectedNodeData,
  reportGraphError,
}: UseStepMutationsParams) {
  const queryClient = useQueryClient();
  const { data } = selection;

  // Create-new affordances for the Add tag / Add to list actions, so a user can
  // make a tag/list inline instead of only choosing an existing one. Both reuse
  // the audience create endpoints and refresh the builder's option lists.
  const createTagMutation = useMutation({
    mutationFn: (name: string) => audienceService.createTag({ name }),
    onSuccess: async (created, name) => {
      await queryClient.invalidateQueries({
        queryKey: audienceQueries.tags().queryKey,
      });
      const label =
        asString((created as { name?: unknown } | null)?.name) || name;
      const tags = Array.from(new Set([...selection.tags, label]));
      updateSelectedNodeData({ tags, tag: tags[0] ?? "" });
      toast.success(`Created and added "${label}".`);
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Couldn't create the tag."),
  });

  const createListMutation = useMutation({
    mutationFn: (name: string) => audienceService.createSegment({ name }),
    onSuccess: async (created, name) => {
      await queryClient.invalidateQueries({
        queryKey: audienceKeys.segmentsAll(),
      });
      const id = asString((created as { id?: unknown } | null)?.id);
      const label =
        asString((created as { name?: unknown } | null)?.name) || name;
      if (id) updateSelectedNodeData({ listId: id, listName: label });
      toast.success(`Created list "${label}".`);
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Couldn't create the list."),
  });

  // Run the DeFi lending Health Factor (`defi_health_factor`) trigger
  // immediately, ignoring its 30-minute schedule. Hits the lending endpoint,
  // which reads on-chain positions for a configured pool/protocol/chain - never
  // wire this to `health_threshold` (the contact-score trigger, which has no
  // pool).
  const runHealthFactorMutation = useMutation({
    mutationFn: async () => automationService.runHealthFactorNow(automationId),
    onSuccess: (res) => {
      const { tone, message } = describeHealthFactorRun(res);
      showOutcome(tone, message);
    },
    onError: (err) => {
      reportGraphError(err, "Couldn't run the health-factor check");
    },
  });

  const runtimeType = runtimeTriggerTypeFor(node, data);

  const runtimeTriggerMutation = useMutation({
    mutationFn: async () => {
      if (isNew || !selectedNode || node?.type !== "trigger") {
        throw new Error("Save the automation before sending a test trigger");
      }
      if (runtimeType === null) {
        // The DeFi trigger has no synthetic test event; it is swept via Run now.
        throw new Error("Use Run now to test this trigger");
      }

      const sourceEventId = `preview-${selectedNode}-${Date.now()}`;
      const sharedPayload = {
        automationId,
        triggerNodeId: selectedNode,
        preview: true,
      };

      switch (runtimeType) {
        case "segment_entered":
          return automationService.triggerSegmentEntered({
            segmentId: asString(data.segmentId) || "preview-segment",
            email: PREVIEW_EMAIL,
            sourceEventId,
            payload: sharedPayload,
          });
        case "list_joined":
          return automationService.triggerListJoined({
            segmentId:
              asString(data.segmentId) ||
              asString(data.listId) ||
              "preview-segment",
            email: PREVIEW_EMAIL,
            sourceEventId,
            payload: sharedPayload,
          });
        case "form_submitted":
          return automationService.triggerFormSubmitted({
            formId: asString(data.formId) || "preview-form",
            email: PREVIEW_EMAIL,
            sourceEventId,
            payload: sharedPayload,
          });
        case "email_opened":
          return automationService.triggerEmailOpened({
            campaignId: automationId,
            email: PREVIEW_EMAIL,
            sourceEventId,
            payload: sharedPayload,
          });
        case "health_threshold":
          return automationService.triggerHealthThreshold({
            score: asNumber(data.score) || 75,
            email: PREVIEW_EMAIL,
            sourceEventId,
            payload: sharedPayload,
          });
        default:
          return automationService.triggerOnchainEvent({
            chain: asString(data.chain) || "base-mainnet",
            event: asString(data.event) || "contract.interaction",
            contractAddress: asString(data.contractAddress) || undefined,
            walletAddress: PREVIEW_WALLET,
            sourceEventId,
            payload: sharedPayload,
          });
      }
    },
    onSuccess: (result) => {
      const { tone, message } = describeTestTriggerOutcome(result);
      showOutcome(tone, message);
    },
    onError: (err) => {
      const message =
        err instanceof Error ? err.message : "Failed to send test trigger";
      toast.error(message);
    },
  });

  return {
    createTagMutation,
    createListMutation,
    runHealthFactorMutation,
    runtimeTriggerMutation,
  };
}

export type StepMutations = ReturnType<typeof useStepMutations>;
