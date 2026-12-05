"use client";

import type { UseFormReturn } from "react-hook-form";

import { SendConfirmDialog } from "@/components/common/send-confirm-dialog";

import { useSendConfirmDetails } from "@/campaigns/hooks/use-send-confirm-details";
import type { ChannelFlags } from "@/campaigns/types/campaign-form";
import type { CampaignFormData } from "@/campaigns/validations";

interface SendConfirmProps {
  form: UseFormReturn<CampaignFormData>;
  flags: ChannelFlags;
  estimate: number | null;
  activeTimezone: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isLaunching: boolean;
  onConfirm: () => void;
}

/** The pre-send guard: the real launch only fires once the user confirms. */
export function SendConfirm({
  form,
  flags,
  estimate,
  activeTimezone,
  open,
  onOpenChange,
  isLaunching,
  onConfirm,
}: SendConfirmProps) {
  const { details, isScheduled } = useSendConfirmDetails(
    form,
    flags,
    estimate,
    activeTimezone
  );
  const schedules = !flags.isWallet && isScheduled;

  return (
    <SendConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={schedules ? "Schedule this campaign?" : "Send this campaign?"}
      description={
        flags.isWhatsapp
          ? "This sends your approved WhatsApp template to the opted-in wallets below."
          : flags.isSms
            ? "This sends an SMS to the opted-in wallets below."
            : flags.isPush
              ? "This delivers an in-app push to the wallets below."
              : isScheduled
                ? "It will send automatically at the scheduled time."
                : "This sends to the recipients below right away."
      }
      details={details}
      confirmLabel={schedules ? "Schedule" : "Send now"}
      confirmingLabel={schedules ? "Scheduling…" : "Sending…"}
      confirming={isLaunching}
      onConfirm={onConfirm}
    />
  );
}
