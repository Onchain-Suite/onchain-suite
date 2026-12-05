"use client";

import { useMemo } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";

import type { SendConfirmDetail } from "@/components/common/send-confirm-dialog";

import type { ChannelFlags } from "@/campaigns/types/campaign-form";
import { recipientLabel } from "@/campaigns/utils/channel-flags";
import { formatConfirmDelivery } from "@/campaigns/utils/schedule";
import { channelLabel } from "@/campaigns/utils/wizard-summary";
import type { CampaignFormData } from "@/campaigns/validations";

export interface SendConfirmDetails {
  details: SendConfirmDetail[];
  isScheduled: boolean;
}

/**
 * The minimal "what's about to happen" summary for the pre-send guard. The
 * schedule is read from the form when the summary is (re)built, i.e. when the
 * estimate, channel, name or send option changes.
 */
export function useSendConfirmDetails(
  form: UseFormReturn<CampaignFormData>,
  flags: ChannelFlags,
  estimate: number | null,
  activeTimezone: string
): SendConfirmDetails {
  const [campaignNameRaw, sendOption] = useWatch({
    control: form.control,
    name: ["campaignName", "sendOption"],
  });
  const campaignName = campaignNameRaw ?? "";
  const channel = channelLabel(flags);
  const { isWallet } = flags;

  const details = useMemo<SendConfirmDetail[]>(() => {
    const delivery = formatConfirmDelivery({
      isWallet,
      isScheduled: sendOption === "schedule",
      timezone: activeTimezone,
      scheduleDate: form.getValues("scheduleDate"),
      scheduleTime: form.getValues("scheduleTime"),
    });

    return [
      {
        label: "Campaign",
        value: campaignName.trim() || "Untitled campaign",
      },
      { label: "Channel", value: channel },
      { label: "Recipients", value: recipientLabel(estimate, isWallet) },
      { label: "Delivery", value: delivery },
    ];
  }, [
    estimate,
    isWallet,
    campaignName,
    channel,
    sendOption,
    form,
    activeTimezone,
  ]);

  return { details, isScheduled: sendOption === "schedule" };
}
