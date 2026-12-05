import type { Control } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { getCtaUrlError } from "@/campaigns/utils/in-app-message-copy";
import type { CampaignFormData } from "@/campaigns/validations";

interface InAppCta {
  ctaUrl: string;
  ctaUrlError: string;
}

/** The CTA link and its validation message, subscribed in the leaf that shows them. */
export function useInAppMessageCta(
  control: Control<CampaignFormData>
): InAppCta {
  const ctaUrl = useWatch({ control, name: "pushCtaUrl" }) ?? "";
  return { ctaUrl, ctaUrlError: getCtaUrlError(ctaUrl) };
}
