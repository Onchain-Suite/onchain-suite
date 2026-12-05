import { memo } from "react";
import type { Control } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { Input } from "@/components/ui/input";

import { FieldLabel } from "@/campaigns/components/campaign-form/in-app/field-label";
import { useInAppMessageCta } from "@/campaigns/hooks/use-in-app-message-cta";
import type { InAppFieldSetter } from "@/campaigns/types/in-app-message";
import type { CampaignFormData } from "@/campaigns/validations";

interface CtaFieldsProps {
  control: Control<CampaignFormData>;
  onSet: InAppFieldSetter;
}

/** Button label + link for the web placements. */
export const CtaFields = memo(function CtaFields({
  control,
  onSet,
}: CtaFieldsProps) {
  const ctaLabel = useWatch({ control, name: "pushCtaLabel" }) ?? "";
  const { ctaUrl, ctaUrlError } = useInAppMessageCta(control);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <FieldLabel>Button label</FieldLabel>
        <Input
          value={ctaLabel}
          onChange={(e) => onSet("pushCtaLabel", e.target.value)}
          placeholder="Open app"
          className="h-10 rounded-xl"
        />
      </div>
      <div>
        <FieldLabel>Button link</FieldLabel>
        <Input
          value={ctaUrl}
          onChange={(e) => onSet("pushCtaUrl", e.target.value)}
          placeholder="https://yourapp.com/page"
          className="h-10 rounded-xl font-mono text-sm"
        />
        {ctaUrlError ? (
          <p className="mt-1 text-xs text-destructive">{ctaUrlError}</p>
        ) : null}
      </div>
    </div>
  );
});
