import type { Control } from "react-hook-form";
import { useWatch } from "react-hook-form";

import type {
  PushFrequency,
  PushPlacement,
} from "@/campaigns/campaigns.service";
import { IN_APP_DEFAULTS } from "@/campaigns/constants/in-app-message";
import { previewBlurb } from "@/campaigns/utils/in-app-message-copy";
import type { CampaignFormData } from "@/campaigns/validations";

interface InAppMessagePreviewState {
  placement: PushPlacement;
  title: string;
  body: string;
  ctaLabel: string;
  accent: string;
  dismissible: boolean;
  blurb: string;
}

/** Everything the live preview shows, read straight from the form. */
export function useInAppMessagePreview(
  control: Control<CampaignFormData>
): InAppMessagePreviewState {
  const placement: PushPlacement =
    useWatch({ control, name: "pushPlacement" }) ?? IN_APP_DEFAULTS.placement;
  const title = useWatch({ control, name: "emailSubject" }) ?? "";
  const body = useWatch({ control, name: "pushBody" }) ?? "";
  const ctaLabel = useWatch({ control, name: "pushCtaLabel" }) ?? "";
  const accent =
    useWatch({ control, name: "pushAccent" }) ?? IN_APP_DEFAULTS.accent;
  const dismissible =
    useWatch({ control, name: "pushDismissible" }) ??
    IN_APP_DEFAULTS.dismissible;
  const frequency: PushFrequency =
    useWatch({ control, name: "pushFrequency" }) ?? IN_APP_DEFAULTS.frequency;

  return {
    placement,
    title,
    body,
    ctaLabel,
    accent,
    dismissible,
    blurb: previewBlurb(placement, frequency),
  };
}
