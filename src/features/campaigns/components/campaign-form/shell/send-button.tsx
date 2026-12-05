"use client";

import { Clock01Icon, RefreshIcon, SentIcon } from "@hugeicons/core-free-icons";
import { memo } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useFormState, useWatch } from "react-hook-form";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { formatRecipientCount } from "@/campaigns/utils/channel-flags";
import type { CampaignFormData } from "@/campaigns/validations";
import { EMAIL_SAVE_BLOCKED_REASON, type EmailSaveBlock } from "@/presend";
import { SaveBlockedReason } from "@/presend/client";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");
const ClockIcon = hugeicon(Clock01Icon, "ClockIcon");
const PaperAirplaneIcon = hugeicon(SentIcon, "PaperAirplaneIcon");

interface SendButtonProps {
  form: UseFormReturn<CampaignFormData>;
  campaignId: string | undefined;
  canSend: boolean;
  estimate: number | null;
  emailSaveBlock: EmailSaveBlock | null;
}

/** The final step's submit: "Send to N" / "Schedule for N", with a spinner while
 *  the form submits and a reason when an unsaved email design blocks it. */
export const SendButton = memo(function SendButton({
  form,
  campaignId,
  canSend,
  estimate,
  emailSaveBlock,
}: SendButtonProps) {
  const [channel, sendOption] = useWatch({
    control: form.control,
    name: ["channel", "sendOption"],
  });
  const { isSubmitting } = useFormState({ control: form.control });
  const sendIsPush = channel === "in-app-push";
  const sendIsWallet = sendIsPush || channel === "telegram";
  const sendIsScheduled = sendOption === "schedule";
  const audienceLabel =
    estimate !== null
      ? formatRecipientCount(estimate, sendIsWallet)
      : "your audience";

  return (
    <SaveBlockedReason
      reason={emailSaveBlock ? EMAIL_SAVE_BLOCKED_REASON : null}
    >
      <Button
        type="submit"
        disabled={
          !campaignId || !canSend || isSubmitting || Boolean(emailSaveBlock)
        }
        className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl px-6 transition-all duration-300 ease-in-out hover:shadow-lg"
      >
        {isSubmitting ? (
          <>
            <ArrowPathIcon
              aria-hidden="true"
              className="mr-2 h-4 w-4 animate-spin"
            />
            {sendIsScheduled ? "Scheduling…" : "Sending…"}
          </>
        ) : (
          <>
            {sendIsScheduled && !sendIsPush
              ? `Schedule for ${audienceLabel}`
              : `Send to ${audienceLabel}`}
            {sendIsScheduled && !sendIsPush ? (
              <ClockIcon aria-hidden="true" className="ml-2 h-4 w-4" />
            ) : (
              <PaperAirplaneIcon aria-hidden="true" className="ml-2 h-4 w-4" />
            )}
          </>
        )}
      </Button>
    </SaveBlockedReason>
  );
});
