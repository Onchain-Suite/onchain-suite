"use client";

import { useEffect, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { campaignsService } from "@/campaigns/campaigns.service";
import {
  buildHydrationValues,
  hydrationFlags,
} from "@/campaigns/utils/campaign-hydration";
import type { CampaignFormData } from "@/campaigns/validations";

export interface CampaignHydrationParams {
  form: UseFormReturn<CampaignFormData>;
  campaignId: string | undefined;
  initialCampaignFromUrl: string | undefined;
  activeTimezone: string;
}

export interface CampaignHydrationState {
  isHydratingCampaign: boolean;
  hasHydratedCampaign: boolean;
  /**
   * Hydration completing (Promise.allSettled) is not the same as it
   * succeeding: a rejected getAudience/getContent still marks the campaign
   * "hydrated" while the form holds empty defaults. Writes are gated on these
   * so a failed load can't be persisted back over the saved campaign.
   */
  audienceHydrationOk: boolean;
  contentHydrationOk: boolean;
}

/** Load a saved draft into the form (once), tracking which loads succeeded. */
export function useCampaignHydration({
  form,
  campaignId,
  initialCampaignFromUrl,
  activeTimezone,
}: CampaignHydrationParams): CampaignHydrationState {
  const [isHydratingCampaign, setIsHydratingCampaign] = useState(false);
  const [hasHydratedCampaign, setHasHydratedCampaign] = useState(false);
  const [audienceHydrationOk, setAudienceHydrationOk] = useState(false);
  const [contentHydrationOk, setContentHydrationOk] = useState(false);

  useEffect(() => {
    const hydrate = async () => {
      if (hasHydratedCampaign) return;

      if (!initialCampaignFromUrl) {
        // A new campaign: nothing to load, the form defaults are the source of
        // truth. Settled up front, not once the draft exists, because the
        // draft is only created on the user's first change or Continue.
        setAudienceHydrationOk(true);
        setContentHydrationOk(true);
        setHasHydratedCampaign(true);
        return;
      }
      if (!campaignId) return;

      setIsHydratingCampaign(true);
      try {
        const [campaign, content, audience, tracking, schedule] =
          await Promise.allSettled([
            campaignsService.getCampaign(campaignId),
            campaignsService.getContent(campaignId),
            campaignsService.getAudience(campaignId),
            campaignsService.getTracking(campaignId),
            campaignsService.getSchedule(campaignId),
          ]);
        const results = { campaign, content, audience, tracking, schedule };

        const flags = hydrationFlags(results);
        setAudienceHydrationOk(flags.audienceOk);
        setContentHydrationOk(flags.contentOk);

        const nextValues = buildHydrationValues(results, activeTimezone);
        if (Object.keys(nextValues).length > 0) {
          form.reset({ ...form.getValues(), ...nextValues });
        }
      } catch (e) {
        const message =
          e instanceof Error ? e.message : "Failed to load campaign";
        toast.error(message);
      } finally {
        setHasHydratedCampaign(true);
        setIsHydratingCampaign(false);
      }
    };

    hydrate().catch(() => undefined);
  }, [
    activeTimezone,
    campaignId,
    form,
    hasHydratedCampaign,
    initialCampaignFromUrl,
  ]);

  return {
    isHydratingCampaign,
    hasHydratedCampaign,
    audienceHydrationOk,
    contentHydrationOk,
  };
}
