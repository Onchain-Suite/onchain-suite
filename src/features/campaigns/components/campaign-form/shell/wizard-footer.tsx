"use client";

import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { memo } from "react";
import type { UseFormReturn } from "react-hook-form";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { SendButton } from "@/campaigns/components/campaign-form/shell/send-button";
import { TOTAL_STEPS } from "@/campaigns/constants/campaign-form";
import type { CampaignFormData } from "@/campaigns/validations";
import type { EmailSaveBlock } from "@/presend";

const ArrowLeftIcon = hugeicon(ArrowLeft01Icon, "ArrowLeftIcon");
const ArrowRightIcon = hugeicon(ArrowRight01Icon, "ArrowRightIcon");

interface WizardFooterProps {
  form: UseFormReturn<CampaignFormData>;
  currentStep: number;
  campaignId: string | undefined;
  isBootstrapping: boolean;
  isHydrating: boolean;
  audienceHydrationOk: boolean;
  contentHydrationOk: boolean;
  canLaunchCampaigns: boolean;
  estimate: number | null;
  emailSaveBlock: EmailSaveBlock | null;
  onBack: () => void;
  onNext: () => void;
}

/** Navigation. The final step owns the send-timing actions and the send
 *  button, so its footer only navigates back. */
export const WizardFooter = memo(function WizardFooter({
  form,
  currentStep,
  campaignId,
  isBootstrapping,
  isHydrating,
  audienceHydrationOk,
  contentHydrationOk,
  canLaunchCampaigns,
  estimate,
  emailSaveBlock,
  onBack,
  onNext,
}: WizardFooterProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-4 sm:px-6">
      <Button
        type="button"
        variant="ghost"
        onClick={onBack}
        disabled={currentStep === 1 || isBootstrapping}
        className="rounded-xl transition-all duration-300 disabled:opacity-50"
      >
        <ArrowLeftIcon aria-hidden="true" className="mr-2 h-4 w-4" />
        Back
      </Button>

      {currentStep < TOTAL_STEPS ? (
        <Button
          type="button"
          onClick={onNext}
          disabled={
            // No `!campaignId` here: a new campaign's draft is created by this
            // very click (see useCampaignBootstrap), not on page load.
            isBootstrapping ||
            isHydrating ||
            // Continue persists from the form (audience on step 1, content on
            // step 2), so block until the load it would overwrite succeeded.
            (currentStep === 1 ? !audienceHydrationOk : !contentHydrationOk)
          }
          className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl px-6 transition-all duration-300 ease-in-out hover:shadow-lg"
        >
          Continue
          <ArrowRightIcon aria-hidden="true" className="ml-2 h-4 w-4" />
        </Button>
      ) : (
        <SendButton
          form={form}
          campaignId={campaignId}
          canSend={
            canLaunchCampaigns &&
            !isBootstrapping &&
            !isHydrating &&
            contentHydrationOk
          }
          estimate={estimate}
          emailSaveBlock={emailSaveBlock}
        />
      )}
    </div>
  );
});
