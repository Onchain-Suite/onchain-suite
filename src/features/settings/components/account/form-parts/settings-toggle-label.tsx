import { memo } from "react";

import { Label } from "@/components/ui/label";

interface SettingsToggleLabelProps {
  /** Id of the switch this label controls. */
  htmlFor: string;
  label: string;
  description: string;
}

/** Label plus helper text for a switch row; the switch sits beside it. */
export const SettingsToggleLabel = memo(function SettingsToggleLabel({
  htmlFor,
  label,
  description,
}: SettingsToggleLabelProps) {
  return (
    <div className="space-y-1">
      <Label htmlFor={htmlFor} className="cursor-pointer text-sm font-medium">
        {label}
      </Label>
      <p className="text-xs text-muted-foreground">{description}</p>
    </div>
  );
});
