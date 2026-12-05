"use client";

import { ReviewRow } from "@/campaigns/components/campaign-form/preview/review-row";
import type { CampaignFormData } from "@/campaigns/validations";

interface ReviewDetailsProps {
  values: CampaignFormData;
  isPush: boolean;
  isWallet: boolean;
  audienceSummary: string;
  scheduleLabel: string;
  /** Jumps the wizard back to an earlier step. */
  onEditStep?: (step: number) => void;
}

/** Details checklist: one glanceable row per decision, each with a
 *  jump-back-and-edit affordance. */
export function ReviewDetails({
  values,
  isPush,
  isWallet,
  audienceSummary,
  scheduleLabel,
  onEditStep,
}: ReviewDetailsProps) {
  const edit = (step: number) =>
    onEditStep ? () => onEditStep(step) : undefined;
  return (
    <div>
      <div className="text-sm font-medium text-foreground">Details</div>
      <div className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        <ReviewRow label="Audience" value={audienceSummary} onEdit={edit(1)} />
        <ReviewRow
          label={isPush ? "Notification" : "Message"}
          value={values.emailSubject || "No subject"}
          onEdit={edit(2)}
        />
        {!isWallet ? (
          <ReviewRow
            label="From"
            value={
              `${values.senderName ? `${values.senderName} ` : ""}${
                (values.senderEmail ?? "").trim() || "-"
              }`.trim() || "-"
            }
            onEdit={edit(2)}
          />
        ) : null}
        <ReviewRow label="Delivery" value={scheduleLabel} />
        <ReviewRow
          label="Tracking"
          value={values.trackingParameters ? "UTM tracking on" : "Tracking off"}
          onEdit={edit(1)}
        />
      </div>
    </div>
  );
}
