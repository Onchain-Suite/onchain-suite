import { Input } from "@/components/ui/input";

import { MESSAGE_LIMIT_NUMBER_CLASS } from "@/settings/constants/message-limit";
import { MAX_PER_CONTACT, WINDOW_DAYS } from "@/settings/utils/frequency-cap";
import type { FrequencyCapDraft } from "@/settings/utils/frequency-cap-form";

interface MessageLimitFieldsProps {
  draft: FrequencyCapDraft;
  onChange: (patch: Partial<FrequencyCapDraft>) => void;
  maxValid: boolean;
  daysValid: boolean;
  /** The boxes are read-only while saving or for non-admins. */
  disabled: boolean;
}

/** "At most [N] messages per contact every [D] days", plus its range error. */
export function MessageLimitFields({
  draft,
  onChange,
  maxValid,
  daysValid,
  disabled,
}: MessageLimitFieldsProps) {
  return (
    <>
      <div
        className={`flex flex-wrap items-center gap-2 border-t border-border/50 pt-5 text-sm text-foreground ${draft.enabled ? "" : "opacity-60"}`}
      >
        <span>At most</span>
        <Input
          type="number"
          inputMode="numeric"
          min={MAX_PER_CONTACT.min}
          max={MAX_PER_CONTACT.max}
          aria-label="Messages per contact"
          aria-invalid={!maxValid}
          value={draft.maxText}
          disabled={disabled || !draft.enabled}
          onChange={(e) => onChange({ maxText: e.target.value })}
          className={MESSAGE_LIMIT_NUMBER_CLASS}
        />
        <span>messages per contact every</span>
        <Input
          type="number"
          inputMode="numeric"
          min={WINDOW_DAYS.min}
          max={WINDOW_DAYS.max}
          aria-label="Days"
          aria-invalid={!daysValid}
          value={draft.daysText}
          disabled={disabled || !draft.enabled}
          onChange={(e) => onChange({ daysText: e.target.value })}
          className={MESSAGE_LIMIT_NUMBER_CLASS}
        />
        <span>days</span>
      </div>
      {draft.enabled && (!maxValid || !daysValid) ? (
        <p className="text-xs text-destructive">
          Use {MAX_PER_CONTACT.min} to {MAX_PER_CONTACT.max} messages and{" "}
          {WINDOW_DAYS.min} to {WINDOW_DAYS.max} days.
        </p>
      ) : null}
    </>
  );
}
