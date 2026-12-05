"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { UseFormReturn } from "react-hook-form";
import { useForm } from "react-hook-form";

import { CAMPAIGN_FORM_DEFAULTS } from "@/campaigns/constants/campaign-form";
import {
  type CampaignFormData,
  campaignFormSchema,
} from "@/campaigns/validations";

/** The wizard's react-hook-form instance: zod resolver plus the draft defaults. */
export function useCampaignForm(): UseFormReturn<CampaignFormData> {
  return useForm<CampaignFormData>({
    resolver: zodResolver(campaignFormSchema),
    defaultValues: CAMPAIGN_FORM_DEFAULTS,
  });
}
