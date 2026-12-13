import { memo } from "react";

import { Label } from "@/components/ui/label";

import { AI_WHO_OPTIONS } from "@/settings/constants/ai-settings";
import type { AiSettings } from "@/settings/messaging-settings.service";

interface AiWhoSelectProps {
  value: AiSettings["who"];
  onChange: (next: AiSettings["who"]) => void;
  disabled: boolean;
}

/** "Who can ask" select for Intelligence AI. */
export const AiWhoSelect = memo(function AiWhoSelect({
  value,
  onChange,
  disabled,
}: AiWhoSelectProps) {
  return (
    <div className="space-y-2 border-t border-border/50 pt-5">
      <Label htmlFor="ai-who">Who can ask</Label>
      <select
        id="ai-who"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as AiSettings["who"])}
        className="h-10 w-full max-w-xs rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-60"
      >
        {AI_WHO_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
});
