"use client";

import { useId } from "react";

import {
  PROPERTY_HINT_CLASS,
  PROPERTY_INPUT_CLASS,
  PROPERTY_LABEL_CLASS,
} from "../property-select";
import { CONDITION_ERROR_CLASS } from "@/features/automation/components/conditions/condition-classes";
import {
  eventNameStatus,
  normalizeEventName,
} from "@/features/automation/utils/conditions/event-name";

export interface EventNameOption {
  value: string;
  label: string;
}

/**
 * An event name: picked from what the workspace has sent, or typed. A name
 * the app has not sent yet is still valid (the catalog's `allowCustom`), so
 * this is a text box with suggestions, not a closed list. What is stored is
 * lower-cased, as the backend compares it; a name it would reject is flagged
 * here rather than at save.
 */
export function EventNameField({
  label,
  value,
  options,
  onChange,
  placeholder = "passport_completed",
  hint,
  optional,
  hideLabel,
  children,
}: {
  label: string;
  value: string;
  options: readonly EventNameOption[];
  onChange: (next: string) => void;
  placeholder?: string;
  hint?: React.ReactNode;
  optional?: boolean;
  /** Keep the label for screen readers only (inside a condition row). */
  hideLabel?: boolean;
  /** Issues for this field, drawn under it. */
  children?: React.ReactNode;
}) {
  const listId = useId();
  const inputId = useId();
  const status = eventNameStatus(
    value,
    options.map((o) => o.value)
  );
  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        className={hideLabel ? "sr-only" : PROPERTY_LABEL_CLASS}
      >
        {label}
        {optional ? " (optional)" : ""}
      </label>
      <input
        id={inputId}
        className={`${PROPERTY_INPUT_CLASS} font-mono`}
        list={options.length > 0 ? listId : undefined}
        placeholder={placeholder}
        value={value}
        aria-invalid={status === "invalid" || undefined}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => onChange(e.target.value.toLowerCase())}
        onBlur={(e) => {
          const clean = normalizeEventName(e.target.value);
          if (clean !== e.target.value) onChange(clean);
        }}
      />
      {options.length > 0 ? (
        <datalist id={listId}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label === o.value ? undefined : o.label}
            </option>
          ))}
        </datalist>
      ) : null}
      {status === "invalid" ? (
        <p className={CONDITION_ERROR_CLASS} role="alert">
          Use up to 64 letters, numbers, dots, colons, dashes or underscores.
        </p>
      ) : status === "not_received" ? (
        <p className={PROPERTY_HINT_CLASS}>
          <span className="font-medium text-foreground">Not received yet.</span>{" "}
          It still works: the journey reacts once your app sends it.
        </p>
      ) : null}
      {hint ? <p className={PROPERTY_HINT_CLASS}>{hint}</p> : null}
      {children}
    </div>
  );
}
