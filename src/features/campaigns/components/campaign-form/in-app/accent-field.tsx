import { memo } from "react";
import type { Control } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { cn } from "@/lib/utils";

import { FieldLabel } from "@/campaigns/components/campaign-form/in-app/field-label";
import { ACCENTS, IN_APP_DEFAULTS } from "@/campaigns/constants/in-app-message";
import type { InAppFieldSetter } from "@/campaigns/types/in-app-message";
import type { CampaignFormData } from "@/campaigns/validations";

interface AccentFieldProps {
  control: Control<CampaignFormData>;
  onSet: InAppFieldSetter;
}

export const AccentField = memo(function AccentField({
  control,
  onSet,
}: AccentFieldProps) {
  const accent =
    useWatch({ control, name: "pushAccent" }) ?? IN_APP_DEFAULTS.accent;

  return (
    <div>
      <FieldLabel>Accent</FieldLabel>
      <div className="flex items-center gap-2">
        {ACCENTS.map((color) => (
          <button
            key={color}
            type="button"
            aria-label={`Accent ${color}`}
            onClick={() => onSet("pushAccent", color)}
            className={cn(
              "h-9 w-9 rounded-lg border-2 transition-transform",
              accent === color
                ? "border-primary"
                : "border-transparent hover:scale-105"
            )}
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
    </div>
  );
});
