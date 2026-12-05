"use client";

import { memo } from "react";
import type { UseFormReturn } from "react-hook-form";

import { WizardSummary } from "@/campaigns/components/campaign-form/wizard-summary";
import { useWizardSummary } from "@/campaigns/hooks/use-wizard-summary";
import type { ChannelFlags } from "@/campaigns/types/campaign-form";
import type { CampaignFormData } from "@/campaigns/validations";

interface WizardSummaryPanelProps {
  form: UseFormReturn<CampaignFormData>;
  organizationId: string | null;
  flags: ChannelFlags;
  estimate: number | null;
}

/** The persistent right-column summary, kept in sync across steps. */
export const WizardSummaryPanel = memo(function WizardSummaryPanel({
  form,
  organizationId,
  flags,
  estimate,
}: WizardSummaryPanelProps) {
  const { summary, pushRows, smartSending } = useWizardSummary(
    form,
    organizationId,
    flags
  );
  return (
    <WizardSummary
      estimatedRecipients={estimate}
      estimateLabel={
        flags.isWallet ? "Estimated wallets" : "Estimated recipients"
      }
      rows={pushRows}
      channel={summary.channel}
      sender={summary.sender}
      template={summary.template}
      delivery={summary.delivery}
      smartSending={smartSending}
    />
  );
});
