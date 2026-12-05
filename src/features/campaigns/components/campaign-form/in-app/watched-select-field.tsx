import { memo } from "react";
import type { Control } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { SelectField } from "@/campaigns/components/campaign-form/in-app/select-field";
import { IN_APP_DEFAULTS } from "@/campaigns/constants/in-app-message";
import type {
  InAppFieldSetter,
  SelectOption,
} from "@/campaigns/types/in-app-message";
import type { CampaignFormData } from "@/campaigns/validations";

type SelectFormField =
  "pushTrigger" | "pushFrequency" | "pushExpiresDays" | "pushMaxPerSession";

interface WatchedSelectFieldProps {
  control: Control<CampaignFormData>;
  name: SelectFormField;
  label: string;
  options: readonly SelectOption[];
  onSet: InAppFieldSetter;
  hint?: string;
}

const FALLBACK: Record<SelectFormField, string> = {
  pushTrigger: IN_APP_DEFAULTS.trigger,
  pushFrequency: IN_APP_DEFAULTS.frequency,
  pushExpiresDays: IN_APP_DEFAULTS.expiresDays,
  pushMaxPerSession: IN_APP_DEFAULTS.maxPerSession,
};

/** A select subscribed to its own form field, so siblings never re-render with it. */
export const WatchedSelectField = memo(function WatchedSelectField({
  control,
  name,
  ...rest
}: WatchedSelectFieldProps) {
  const value: string | undefined = useWatch({ control, name });
  return <SelectField name={name} value={value ?? FALLBACK[name]} {...rest} />;
});
