import { memo } from "react";
import type { Control } from "react-hook-form";

import { Input } from "@/components/ui/input";

import { FieldLabel } from "@/campaigns/components/campaign-form/in-app/field-label";
import { useInAppMessageCta } from "@/campaigns/hooks/use-in-app-message-cta";
import type { InAppFieldSetter } from "@/campaigns/types/in-app-message";
import type { CampaignFormData } from "@/campaigns/validations";

interface DeepLinkFieldProps {
  control: Control<CampaignFormData>;
  onSet: InAppFieldSetter;
}

/** The mobile-push destination: where the app opens when the notification is tapped. */
export const DeepLinkField = memo(function DeepLinkField({
  control,
  onSet,
}: DeepLinkFieldProps) {
  const { ctaUrl, ctaUrlError } = useInAppMessageCta(control);

  return (
    <div>
      <FieldLabel>Deep link</FieldLabel>
      <Input
        value={ctaUrl}
        onChange={(e) => onSet("pushCtaUrl", e.target.value)}
        placeholder="https://yourapp.com/page"
        className="h-10 rounded-xl font-mono text-sm"
      />
      {ctaUrlError ? (
        <p className="mt-1 text-xs text-destructive">{ctaUrlError}</p>
      ) : (
        <p className="mt-1 text-xs text-muted-foreground">
          Where the app opens when the notification is tapped.
        </p>
      )}
    </div>
  );
});
