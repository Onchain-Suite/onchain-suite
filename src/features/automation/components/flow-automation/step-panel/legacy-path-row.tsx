"use client";

import { PROPERTY_HINT_CLASS } from "../property-select";
import { CONDITION_LINK_CLASS } from "@/features/automation/components/conditions/condition-classes";
import { RemoveRowButton } from "@/features/automation/components/conditions/remove-row-button";
import type { LegacyPath } from "@/features/automation/utils/data-steps/branch-rules";

const valueText = (value: unknown): string =>
  value === undefined || value === null ? "" : String(value);

/**
 * A rule saved before contact conditions. It reads the entry's own data, not
 * the contact's fields, so it is shown as it is and offered as a conversion
 * rather than edited in a form that would mean something different.
 */
export function LegacyPathRow({
  index,
  path,
  targetLabel,
  onConvert,
  onRemove,
}: {
  index: number;
  path: LegacyPath;
  targetLabel: string;
  onConvert: () => void;
  onRemove: () => void;
}) {
  const valueless = path.operator === "exists";
  return (
    <li className="space-y-2 rounded-xl border border-border bg-background p-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          Path {index + 1}
        </span>
        <RemoveRowButton
          label={`Remove path ${index + 1}`}
          onClick={onRemove}
        />
      </div>
      <p className={PROPERTY_HINT_CLASS}>
        <span className="font-mono font-medium text-foreground">
          {path.field || "(no field)"} {path.operator}
          {valueless ? "" : ` ${valueText(path.value)}`}
        </span>
        {targetLabel ? `, then ${targetLabel}` : ""}
      </p>
      <p className={PROPERTY_HINT_CLASS}>
        Set up before contact conditions: it checks the data the contact entered
        with, not their saved fields.
      </p>
      <button
        type="button"
        className={CONDITION_LINK_CLASS}
        onClick={onConvert}
      >
        Convert to a contact field condition
      </button>
    </li>
  );
}
