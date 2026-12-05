"use client";

import { memo } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { InAppReadinessNotice } from "./in-app-readiness-notice";
import type { PushPlacement } from "@/campaigns/campaigns.service";
import { DeepLinkField } from "@/campaigns/components/campaign-form/in-app/deep-link-field";
import { MessageField } from "@/campaigns/components/campaign-form/in-app/message-field";
import { PlacementPicker } from "@/campaigns/components/campaign-form/in-app/placement-picker";
import { PreviewPanel } from "@/campaigns/components/campaign-form/in-app/preview-panel";
import { TitleField } from "@/campaigns/components/campaign-form/in-app/title-field";
import { WebDeliveryFields } from "@/campaigns/components/campaign-form/in-app/web-delivery-fields";
import { IN_APP_DEFAULTS } from "@/campaigns/constants/in-app-message";
import { useInAppMessageSetter } from "@/campaigns/hooks/use-in-app-message-setter";
import type { InAppReadiness } from "@/campaigns/utils/inapp-readiness";
import type { CampaignFormData } from "@/campaigns/validations";

export type { PushPlacement };
export type { InAppPreviewProps } from "@/campaigns/components/campaign-form/in-app/in-app-preview";
export { InAppPreview } from "@/campaigns/components/campaign-form/in-app/in-app-preview";

export interface InAppMessageStepProps {
  form: UseFormReturn<CampaignFormData>;
  /** The org's verified domain, shown in the preview's mock browser chrome. */
  appDomain?: string;
  /** Short brand mark (org initials) for the notification badge. */
  brandMark?: string;
  /** Per-channel delivery readiness (web SDK / mobile push), for the setup notice. */
  readiness?: InAppReadiness;
  readinessLoading?: boolean;
}

/**
 * Step 2 for in-app push campaigns: a purpose-built notification composer with
 * a live, placement-aware preview. Title maps to `emailSubject` (the shared
 * push title); the rest of the display/delivery settings are frontend-only
 * until the in-app settings API ships.
 */
export const InAppMessageStep = memo(function InAppMessageStep({
  form,
  appDomain = IN_APP_DEFAULTS.appDomain,
  brandMark = IN_APP_DEFAULTS.brandMark,
  readiness,
  readinessLoading,
}: InAppMessageStepProps) {
  const { control } = form;
  const onSet = useInAppMessageSetter(form);
  const placement: PushPlacement =
    useWatch({ control, name: "pushPlacement" }) ?? IN_APP_DEFAULTS.placement;
  const isMobile = placement === "mobile-push";

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">
          What are you sending?
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Write the notification and set where it opens.
        </p>
      </div>

      {readiness ? (
        <InAppReadinessNotice
          readiness={readiness}
          isMobile={isMobile}
          isLoading={readinessLoading}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
        <div className="space-y-6">
          <PlacementPicker placement={placement} onSet={onSet} />
          <TitleField control={control} placement={placement} onSet={onSet} />
          <MessageField control={control} onSet={onSet} />
          {isMobile ? (
            <DeepLinkField control={control} onSet={onSet} />
          ) : (
            <WebDeliveryFields control={control} onSet={onSet} />
          )}
        </div>
        <PreviewPanel
          control={control}
          domain={appDomain}
          brandMark={brandMark}
        />
      </div>
    </div>
  );
});
