import { memo } from "react";
import type { Control } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { Switch } from "@/components/ui/switch";

import { FieldLabel } from "@/campaigns/components/campaign-form/in-app/field-label";
import { IN_APP_DEFAULTS } from "@/campaigns/constants/in-app-message";
import type { InAppFieldSetter } from "@/campaigns/types/in-app-message";
import type { CampaignFormData } from "@/campaigns/validations";

interface DismissibleFieldProps {
  control: Control<CampaignFormData>;
  onSet: InAppFieldSetter;
}

export const DismissibleField = memo(function DismissibleField({
  control,
  onSet,
}: DismissibleFieldProps) {
  const dismissible =
    useWatch({ control, name: "pushDismissible" }) ??
    IN_APP_DEFAULTS.dismissible;

  return (
    <div className="flex items-center justify-between gap-4">
      <FieldLabel>Dismissible</FieldLabel>
      <Switch
        checked={dismissible}
        onCheckedChange={(v) => onSet("pushDismissible", v)}
      />
    </div>
  );
});
