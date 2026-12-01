"use client";

import { useId } from "react";

import { Field } from "@/features/automation/components/flow-automation/step-panel/panel-ui";

export interface EventNameOption {
  value: string;
  label: string;
}

/**
 * An event name: picked from what the org has sent, or typed. An event not
 * sent in the last 30 days is still a valid name (the catalog's
 * `allowCustom`), so this is a text box with suggestions, not a closed list.
 */
export function EventNameField({
  label,
  value,
  options,
  onChange,
  placeholder = "passport_completed",
  hint,
  optional,
  children,
}: {
  label: string;
  value: string;
  options: readonly EventNameOption[];
  onChange: (next: string) => void;
  placeholder?: string;
  hint?: React.ReactNode;
  optional?: boolean;
  /** Issues for this field, drawn under it. */
  children?: React.ReactNode;
}) {
  const listId = useId();
  return (
    <Field label={label} hint={hint} optional={optional}>
      <input
        className="abp-input abp-mono"
        aria-label={label}
        list={options.length > 0 ? listId : undefined}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={(e) => {
          const trimmed = e.target.value.trim();
          if (trimmed !== e.target.value) onChange(trimmed);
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
      {children}
    </Field>
  );
}
