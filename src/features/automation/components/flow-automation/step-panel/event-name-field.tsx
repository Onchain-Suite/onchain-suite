"use client";

import { useId } from "react";

import { Field } from "@/automation/components/flow-automation/step-panel/panel-ui";

export interface EventNameOption {
  value: string;
  label: string;
}

export interface EventNameInputProps {
  value: string;
  options: readonly EventNameOption[];
  onChange: (next: string) => void;
  placeholder?: string;
  ariaLabel: string;
  /** Marks the box invalid for assistive tech; the message is the caller's. */
  invalid?: boolean;
}

/**
 * The event-name text box with suggestions, without a label. Shared by the
 * wait step's field below and the condition editor's event rule, so both
 * pick and type a name the same way.
 */
export function EventNameInput({
  value,
  options,
  onChange,
  placeholder = "passport_completed",
  ariaLabel,
  invalid,
}: EventNameInputProps) {
  const listId = useId();
  return (
    <>
      <input
        className="abp-input abp-mono"
        aria-label={ariaLabel}
        aria-invalid={invalid ? true : undefined}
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
    </>
  );
}

export interface EventNameFieldProps {
  label: string;
  value: string;
  options: readonly EventNameOption[];
  onChange: (next: string) => void;
  placeholder?: string;
  hint?: React.ReactNode;
  optional?: boolean;
  /** Issues for this field, drawn under it. */
  children?: React.ReactNode;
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
}: EventNameFieldProps) {
  return (
    <Field label={label} hint={hint} optional={optional}>
      <EventNameInput
        ariaLabel={label}
        value={value}
        options={options}
        onChange={onChange}
        placeholder={placeholder}
      />
      {children}
    </Field>
  );
}
