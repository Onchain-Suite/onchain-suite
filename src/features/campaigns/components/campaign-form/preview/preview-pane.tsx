"use client";

import type { UseFormReturn } from "react-hook-form";

import { EnvelopeHeader } from "@/campaigns/components/campaign-form/preview/envelope-header";
import { PreviewBody } from "@/campaigns/components/campaign-form/preview/preview-body";
import { PreviewPaneHeader } from "@/campaigns/components/campaign-form/preview/preview-pane-header";
import type { useCampaignPreview } from "@/campaigns/hooks/use-campaign-preview";
import type { ChannelFlags } from "@/campaigns/types/campaign-form";
import { previewHeading } from "@/campaigns/utils/channel-flags";
import type { CampaignFormData } from "@/campaigns/validations";

interface PreviewPaneProps {
  form: UseFormReturn<CampaignFormData>;
  values: CampaignFormData;
  flags: ChannelFlags;
  campaignId: string;
  preview: ReturnType<typeof useCampaignPreview>;
  recipientLabel: string;
  appDomain?: string;
  brandMark?: string;
}

/** Right column of the review step: heading, send-a-test, envelope, preview. */
export function PreviewPane({
  form,
  values,
  flags,
  campaignId,
  preview,
  recipientLabel,
  appDomain,
  brandMark,
}: PreviewPaneProps) {
  return (
    <div className="min-w-0">
      <PreviewPaneHeader
        form={form}
        campaignId={campaignId}
        heading={previewHeading(flags)}
        canSendTest={!flags.isWallet}
      />

      {!flags.isWallet ? (
        <EnvelopeHeader
          senderName={values.senderName}
          senderEmail={values.senderEmail}
          recipientLabel={recipientLabel}
          subject={values.emailSubject}
        />
      ) : null}

      <PreviewBody
        values={values}
        flags={flags}
        campaignId={campaignId}
        preview={preview}
        appDomain={appDomain}
        brandMark={brandMark}
      />
    </div>
  );
}
