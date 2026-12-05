"use client";

import { memo, useMemo } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { CantLaunchNotice } from "@/campaigns/components/campaign-form/preview/cant-launch-notice";
import { ConversionGoalSection } from "@/campaigns/components/campaign-form/preview/conversion-goal-section";
import { DeliveryPicker } from "@/campaigns/components/campaign-form/preview/delivery-picker";
import { MissingFieldsNotice } from "@/campaigns/components/campaign-form/preview/missing-fields-notice";
import { PreviewPane } from "@/campaigns/components/campaign-form/preview/preview-pane";
import { ReviewDetails } from "@/campaigns/components/campaign-form/preview/review-details";
import { SendPreflightNote } from "@/campaigns/components/campaign-form/send-preflight-note";
import { useCampaignPreview } from "@/campaigns/hooks/use-campaign-preview";
import {
  getChannelFlags,
  recipientLabel as toRecipientLabel,
} from "@/campaigns/utils/channel-flags";
import { formatScheduleLabel } from "@/campaigns/utils/schedule";
import { channelLabel } from "@/campaigns/utils/wizard-summary";
import type { CampaignFormData } from "@/campaigns/validations";

interface CampaignPreviewStepProps {
  form: UseFormReturn<CampaignFormData>;
  campaignId?: string;
  canLaunch: boolean;
  /** Jumps the wizard back to an earlier step from the review checklist. */
  onEditStep?: (step: number) => void;
  /** Live recipient estimate from the audience step, for the "N recipients" copy. */
  estimatedRecipients?: number | null;
  /** Org verified domain, shown in the in-app notification preview. */
  appDomain?: string;
  /** Org initials for the in-app notification badge. */
  brandMark?: string;
}

/**
 * Step 3: review and send. A glanceable checklist, the delivery timing and the
 * conversion goal on the left; the rendered message (or the channel's mock-up)
 * and a send-a-test control on the right.
 */
export const CampaignPreviewStep = memo(function CampaignPreviewStep({
  form,
  campaignId,
  canLaunch,
  onEditStep,
  estimatedRecipients,
  appDomain,
  brandMark,
}: CampaignPreviewStepProps) {
  const normalizedCampaignId = useMemo(() => {
    return campaignId && campaignId.trim().length > 0 ? campaignId.trim() : "";
  }, [campaignId]);

  const values = useWatch({ control: form.control });
  const flags = getChannelFlags(values.channel);
  const preview = useCampaignPreview(
    form,
    normalizedCampaignId,
    values.selectedTemplate ?? "",
    !flags.isWallet
  );

  const isScheduled = values.sendOption === "schedule";
  // Prefer the live recipient estimate over the raw count of selected sources -
  // "3 recipients" reads better than "1 audience source".
  const recipientLabel = toRecipientLabel(
    estimatedRecipients ?? null,
    flags.isWallet
  );
  const audienceSummary = `${recipientLabel}${
    values.smartSending ? " · smart sending" : ""
  }`;
  const timezone =
    typeof values.timezone === "string" && values.timezone.length > 0
      ? values.timezone
      : "UTC";

  const scheduleLabel = useMemo(
    () =>
      formatScheduleLabel({
        isScheduled,
        timezone,
        scheduleDate: values.scheduleDate,
        scheduleTime: values.scheduleTime,
      }),
    [isScheduled, timezone, values.scheduleDate, values.scheduleTime]
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500 p-4 sm:p-6">
      <div className="space-y-0.5">
        <h2 className="text-xl font-semibold text-foreground">
          Ready to send?
        </h2>
        <p className="text-sm text-muted-foreground">
          Give it one last look - this is exactly what lands.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        <div className="space-y-6">
          <ReviewDetails
            values={values as CampaignFormData}
            isPush={flags.isPush}
            isWallet={flags.isWallet}
            audienceSummary={audienceSummary}
            scheduleLabel={scheduleLabel}
            onEditStep={onEditStep}
          />

          {normalizedCampaignId && !flags.isWallet ? (
            <SendPreflightNote campaignId={normalizedCampaignId} />
          ) : null}

          {!canLaunch ? <CantLaunchNotice /> : null}

          {normalizedCampaignId ? (
            <ConversionGoalSection campaignId={normalizedCampaignId} />
          ) : null}

          <DeliveryPicker
            form={form}
            isScheduled={isScheduled}
            isWallet={flags.isWallet}
            scheduleLabel={scheduleLabel}
            immediateChannel={channelLabel(flags)}
          />

          {!flags.isWallet && preview.missingFields.length > 0 ? (
            <MissingFieldsNotice fields={preview.missingFields} />
          ) : null}
        </div>

        <PreviewPane
          form={form}
          values={values as CampaignFormData}
          flags={flags}
          campaignId={normalizedCampaignId}
          preview={preview}
          recipientLabel={recipientLabel}
          appDomain={appDomain}
          brandMark={brandMark}
        />
      </div>
    </div>
  );
});
