import { memo } from "react";
import type { Control } from "react-hook-form";

import { InAppPreview } from "@/campaigns/components/campaign-form/in-app/in-app-preview";
import { PLACEMENT_LABEL } from "@/campaigns/constants/in-app-message";
import { useInAppMessagePreview } from "@/campaigns/hooks/use-in-app-message-preview";
import type { CampaignFormData } from "@/campaigns/validations";

interface PreviewPanelProps {
  control: Control<CampaignFormData>;
  domain: string;
  brandMark: string;
}

/** The sticky live preview; subscribes to the fields it shows. */
export const PreviewPanel = memo(function PreviewPanel({
  control,
  domain,
  brandMark,
}: PreviewPanelProps) {
  const { placement, blurb, ...content } = useInAppMessagePreview(control);

  return (
    <div className="lg:sticky lg:top-6 lg:self-start">
      <p className="mb-2 text-sm font-medium text-foreground">
        Preview · {PLACEMENT_LABEL[placement]}
      </p>
      <InAppPreview
        placement={placement}
        {...content}
        domain={domain}
        brandMark={brandMark}
      />
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {blurb}
      </p>
    </div>
  );
});
