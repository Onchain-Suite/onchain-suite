import { memo } from "react";
import type { Control } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { Textarea } from "@/components/ui/textarea";

import { FieldLabel } from "@/campaigns/components/campaign-form/in-app/field-label";
import type { InAppFieldSetter } from "@/campaigns/types/in-app-message";
import type { CampaignFormData } from "@/campaigns/validations";

interface MessageFieldProps {
  control: Control<CampaignFormData>;
  onSet: InAppFieldSetter;
}

export const MessageField = memo(function MessageField({
  control,
  onSet,
}: MessageFieldProps) {
  const body = useWatch({ control, name: "pushBody" }) ?? "";

  return (
    <div>
      <FieldLabel>Message</FieldLabel>
      <Textarea
        value={body}
        onChange={(e) => onSet("pushBody", e.target.value)}
        placeholder="Write your message…"
        rows={3}
        className="rounded-xl"
      />
    </div>
  );
});
