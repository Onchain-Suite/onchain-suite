"use client";

import { useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { campaignsService } from "@/campaigns/campaigns.service";
import { persistCampaignContent } from "@/campaigns/utils/persist-campaign-content";
import {
  friendlySendTestError,
  isLikelyEmail,
} from "@/campaigns/utils/send-test";
import type { CampaignFormData } from "@/campaigns/validations";

/** The inline "Send a test" control's state and action. */
export function useSendTest(
  form: UseFormReturn<CampaignFormData>,
  campaignId: string
) {
  const [recipient, setRecipient] = useState("");
  const [isSending, setIsSending] = useState(false);

  const send = async () => {
    const to = recipient.trim();
    if (!campaignId || !isLikelyEmail(to)) return;
    setIsSending(true);
    try {
      // A test renders from saved content, so persist the current message +
      // template first - otherwise the test reflects a previous save.
      await persistCampaignContent(campaignId, form.getValues());
      await campaignsService.sendTest(campaignId, { to });
      toast.success(`Test sent to ${to}.`);
    } catch (e) {
      toast.error(friendlySendTestError(e));
    } finally {
      setIsSending(false);
    }
  };

  return { recipient, setRecipient, isSending, send };
}
