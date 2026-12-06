"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import type { UseFormReturn } from "react-hook-form";

import { campaignKeys } from "@/campaigns/campaigns.queries";
import { campaignsService } from "@/campaigns/campaigns.service";
import type { CampaignFormData } from "@/campaigns/validations";

/**
 * Persist the campaign name the moment the user finishes editing it (rather
 * than waiting on the 15s autosave), and refresh the campaigns list so the
 * rename reflects there immediately - works whatever the campaign's status.
 */
export function useCampaignName(
  form: UseFormReturn<CampaignFormData>,
  campaignId: string | undefined
): () => void {
  const queryClient = useQueryClient();
  const lastPersistedNameRef = useRef<string | null>(null);

  return () => {
    if (!campaignId) return;
    const name = (form.getValues("campaignName") ?? "").trim();
    if (!name || name === lastPersistedNameRef.current) return;
    lastPersistedNameRef.current = name;
    campaignsService
      .updateCampaign(campaignId, { name })
      .then(() => {
        queryClient.invalidateQueries({ queryKey: campaignKeys.list() });
      })
      .catch(() => {
        lastPersistedNameRef.current = null;
      });
  };
}
