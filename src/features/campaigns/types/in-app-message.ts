import type { CampaignFormData } from "@/campaigns/validations";

/** Form fields the in-app composer writes. */
export type InAppFieldName = Extract<
  keyof CampaignFormData,
  | "emailSubject"
  | "pushPlacement"
  | "pushBody"
  | "pushCtaLabel"
  | "pushCtaUrl"
  | "pushTrigger"
  | "pushFrequency"
  | "pushAccent"
  | "pushDismissible"
  | "pushDelivery"
  | "pushExpiresDays"
  | "pushMaxPerSession"
>;

/** Stable setter every composer leaf calls to write a field. */
export type InAppFieldSetter = (
  name: InAppFieldName,
  value: string | boolean
) => void;

export interface SelectOption {
  value: string;
  label: string;
}
