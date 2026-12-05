"use client";

import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";

import type {
  CampaignChannel,
  CampaignFormData,
} from "@/campaigns/validations";

export interface AudienceStepFormValues {
  channel: CampaignChannel;
  selectedAudiences: string[];
  smartSending: boolean | undefined;
  windowOverrideDraft: string | undefined;
  trackingParameters: boolean | undefined;
  utmSource: string | undefined;
  utmMedium: string | undefined;
  utmCampaign: string | undefined;
  utmTerm: string | undefined;
  utmContent: string | undefined;
  /** Sunset is ON by default (backend 2026-11-22); this opts the send in. */
  sendToUnengaged: boolean;
}

/**
 * The form values the audience step's logic depends on. The step's leaves
 * subscribe to their own fields, so this only covers what the autosync and the
 * channel branches need.
 */
export function useAudienceStepFormValues(
  form: UseFormReturn<CampaignFormData>
): AudienceStepFormValues {
  const { control } = form;
  // Schema defaults this to "email"; coerce so the typed SendAsSelector and the
  // channel branches never see undefined.
  const channel: CampaignChannel =
    useWatch({ control, name: "channel" }) ?? "email";
  const selectedAudiences = useWatch({ control, name: "selectedAudiences" });
  const smartSending = useWatch({ control, name: "smartSending" });
  const windowOverrideDraft = useWatch({
    control,
    name: "smartSendingWindowHours",
  });
  const trackingParameters = useWatch({ control, name: "trackingParameters" });
  const utmSource = useWatch({ control, name: "utmSource" });
  const utmMedium = useWatch({ control, name: "utmMedium" });
  const utmCampaign = useWatch({ control, name: "utmCampaign" });
  const utmTerm = useWatch({ control, name: "utmTerm" });
  const utmContent = useWatch({ control, name: "utmContent" });
  const sendToUnengaged =
    useWatch({ control, name: "sendToUnengaged" }) === true;
  return {
    channel,
    selectedAudiences,
    smartSending,
    windowOverrideDraft,
    trackingParameters,
    utmSource,
    utmMedium,
    utmCampaign,
    utmTerm,
    utmContent,
    sendToUnengaged,
  };
}
