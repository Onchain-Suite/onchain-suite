"use client";

import { MATCH_MODE_OPTIONS } from "@/automation/constants/conditions";
import type { GroupMode } from "@/automation/utils/conditions/condition-draft";

export interface ConditionModeToggleProps {
  /** Accessible name: "Match" or "Group match". */
  label: string;
  value: GroupMode;
  onChange: (mode: GroupMode) => void;
}

/** "All of these" / "Any of these". */
export function ConditionModeToggle({
  label,
  value,
  onChange,
}: ConditionModeToggleProps) {
  return (
    <div className="abp-seg" role="radiogroup" aria-label={label}>
      {MATCH_MODE_OPTIONS.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          onClick={() => onChange(o.v)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
