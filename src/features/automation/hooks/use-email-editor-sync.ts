"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";

import { isJsonObject } from "@/lib/utils";
import { subscribeEmailDesignSaved } from "@/utils/email-design-channel";

import { automationBuilderKeys } from "@/automation/automation-builder.queries";
import type { EmailTemplateOption } from "@/automation/types";
import type { Node } from "@/automation/types/flow-graph";
import { asString } from "@/automation/utils/coerce";
import {
  emailNodePatch,
  hasEmailPatch,
} from "@/automation/utils/email-node-sync";
import { campaignsService } from "@/campaigns";

/** The email node whose editor is open in another tab. */
interface EmailSyncTarget {
  nodeId: string;
  campaignId: string;
}

interface UseEmailEditorSyncParams {
  automationId: string;
  setNodes: Dispatch<SetStateAction<Node[]>>;
  emailTemplateOptions: EmailTemplateOption[];
  selectedNode: string | null;
  selectedData: Record<string, unknown>;
  updateSelectedNodeData: (patch: Record<string, unknown>) => void;
}

const SYNC_ATTEMPTS = 6;
const SYNC_RETRY_MS = 700;

/**
 * Round trip with the hosted email editor: open it for the selected Send Email
 * step, and pull the saved design's subject / preview / template back onto the
 * step when the editor saves or this tab is shown again.
 */
export function useEmailEditorSync({
  automationId,
  setNodes,
  emailTemplateOptions,
  selectedNode,
  selectedData,
  updateSelectedNodeData,
}: UseEmailEditorSyncParams) {
  const queryClient = useQueryClient();
  const [openingEmailBuilder, setOpeningEmailBuilder] = useState(false);
  // The email node whose editor is open in another tab, so we can pull the saved
  // design's subject / preview / template back onto it when this tab refocuses.
  const emailSyncRef = useRef<EmailSyncTarget | null>(null);
  // Prevents focus + visibilitychange (which both fire on a tab return) from
  // running two overlapping polls at once.
  const emailSyncingRef = useRef(false);

  const syncEmailNodeFromEditor = useCallback(async () => {
    const ref = emailSyncRef.current;
    if (!ref || emailSyncingRef.current) return;
    emailSyncingRef.current = true;
    try {
      // The design is saved in the editor tab; when the user switches back that
      // save can still be in flight, so read a few times until it lands instead
      // of once - a single read silently missed a just-built email, which is why
      // the step never got tagged with the subject / preview.
      for (let attempt = 0; attempt < SYNC_ATTEMPTS; attempt++) {
        let patch: Record<string, unknown> = {};
        try {
          const content = await campaignsService.getEmailContent(
            ref.campaignId
          );
          patch = emailNodePatch(
            {
              subject: content.subject,
              previewText: content.previewText,
              templateId: content.source?.templateId,
            },
            emailTemplateOptions
          );
        } catch {
          // A transient read error should not abandon the sync; keep polling.
        }
        if (hasEmailPatch(patch)) {
          setNodes((nds) =>
            nds.map((n) =>
              n.id === ref.nodeId
                ? {
                    ...n,
                    data: {
                      ...(n.data as Record<string, unknown>),
                      ...patch,
                    },
                  }
                : n
            )
          );
          // Surface a freshly-created template in the picker so the next open
          // and the name lookup see it.
          queryClient.invalidateQueries({
            queryKey: automationBuilderKeys.emailTemplates(),
          });
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, SYNC_RETRY_MS));
      }
    } finally {
      emailSyncingRef.current = false;
    }
  }, [emailTemplateOptions, setNodes, queryClient]);

  // Pull the latest email design back whenever this tab is shown again. The
  // editor opens in another tab, so `visibilitychange` (fires reliably on a
  // tab switch back) is the primary signal; `focus` is kept as a fallback for
  // window-level refocus.
  useEffect(() => {
    const sync = () => {
      syncEmailNodeFromEditor().catch(() => undefined);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") sync();
    };
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [syncEmailNodeFromEditor]);

  // Instant path: the editor tab broadcasts the moment it saves, so reflect the
  // design onto the matching Send Email node right away instead of waiting for
  // this tab to regain focus. The focus/visibility poll above stays as the
  // fallback for browsers without BroadcastChannel or a dropped message.
  useEffect(() => {
    return subscribeEmailDesignSaved((message) => {
      // Apply whatever the broadcast carried immediately (keyed by campaign, so
      // the right node updates even if it was not the one that opened the
      // editor), then reconcile from the authoritative email content.
      const patch = emailNodePatch(
        {
          subject: message.subject,
          previewText: message.previewText,
          templateId: message.templateId,
        },
        emailTemplateOptions
      );
      if (hasEmailPatch(patch)) {
        setNodes((nds) =>
          nds.map((n) =>
            isJsonObject(n.data) &&
            asString(n.data.campaignId) === message.campaignId
              ? { ...n, data: { ...n.data, ...patch } }
              : n
          )
        );
      }
      if (emailSyncRef.current?.campaignId === message.campaignId) {
        syncEmailNodeFromEditor().catch(() => undefined);
      }
    });
  }, [emailTemplateOptions, setNodes, syncEmailNodeFromEditor]);

  // Open the visual email editor for the selected email node. The editor needs a
  // real campaign draft to attach the design to, so we mint one the first time
  // (reused on later opens via the node's `campaignId`) instead of passing the
  // automation id - which is not a campaign and returned 404 "Campaign not
  // found". No template is required: the editor opens blank for from-scratch.
  const openEmailBuilder = async () => {
    setOpeningEmailBuilder(true);
    try {
      const nodeId = selectedNode;
      const templateId = asString(selectedData.templateId);
      let campaignId = asString(selectedData.campaignId);
      if (!campaignId) {
        const created = await campaignsService.createCampaign({
          name: asString(selectedData.subject) || "Automation email",
          type: "email",
          status: "draft",
        });
        if (!created?.id) throw new Error("Failed to create an email draft.");
        campaignId = created.id;
        updateSelectedNodeData({ campaignId });
      }
      // Attaching an existing template: seed the campaign with it so the editor
      // opens that design, and pass `template` so saves update it in place.
      if (templateId) {
        await campaignsService
          .setTemplate(campaignId, { templateId })
          .catch(() => undefined);
      }
      // Remember which node this editor belongs to; on return we read the saved
      // subject / preview / template back off the campaign and reflect them here.
      emailSyncRef.current = nodeId ? { nodeId, campaignId } : null;
      const qs = new URLSearchParams({
        campaign: campaignId,
        returnTo: `/automations/${automationId}`,
        ...(templateId ? { template: templateId } : {}),
        templateName: asString(selectedData.templateName),
        subject: asString(selectedData.subject),
      });
      window.open(
        `/campaigns/editor?${qs.toString()}`,
        "_blank",
        "noopener,noreferrer"
      );
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "We couldn't start the email editor."
      );
    } finally {
      setOpeningEmailBuilder(false);
    }
  };

  return { openingEmailBuilder, openEmailBuilder };
}
