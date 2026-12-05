import { memo } from "react";
import type { Control } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { Input } from "@/components/ui/input";

import type { PushPlacement } from "@/campaigns/campaigns.service";
import { FieldLabel } from "@/campaigns/components/campaign-form/in-app/field-label";
import { TITLE_MAX_LENGTH } from "@/campaigns/constants/in-app-message";
import type { InAppFieldSetter } from "@/campaigns/types/in-app-message";
import type { CampaignFormData } from "@/campaigns/validations";

interface TitleFieldProps {
  control: Control<CampaignFormData>;
  placement: PushPlacement;
  onSet: InAppFieldSetter;
}

export const TitleField = memo(function TitleField({
  control,
  placement,
  onSet,
}: TitleFieldProps) {
  const title = useWatch({ control, name: "emailSubject" }) ?? "";
  const isMobile = placement === "mobile-push";

  return (
    <div>
      <FieldLabel>Title</FieldLabel>
      <div className="relative">
        <Input
          value={title}
          onChange={(e) => onSet("emailSubject", e.target.value)}
          placeholder="Your notification title"
          maxLength={isMobile ? TITLE_MAX_LENGTH.mobile : TITLE_MAX_LENGTH.web}
          className="h-10 rounded-xl pr-12"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
          {title.length}
        </span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {isMobile
          ? "Under 48 characters - longer titles clip on the lock screen."
          : "One line reads best in a banner or slide-in."}
      </p>
    </div>
  );
});
