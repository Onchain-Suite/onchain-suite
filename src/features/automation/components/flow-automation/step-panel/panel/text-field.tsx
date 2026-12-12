"use client";

import { type ReactNode, useId } from "react";

export interface TextFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  optional?: boolean;
  hint?: ReactNode;
  multiline?: boolean;
  type?: "text" | "url" | "number";
}

/** A text field with its label wired up. */
export function TextField({
  label,
  value,
  onChange,
  placeholder,
  optional,
  hint,
  multiline,
  type = "text",
}: TextFieldProps) {
  const id = useId();
  return (
    <div className="abp-field">
      <label className="abp-label" htmlFor={id}>
        {label}
        {optional && <i> (optional)</i>}
      </label>
      {multiline ? (
        <textarea
          id={id}
          rows={3}
          className="abp-input"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          id={id}
          type={type}
          className="abp-input"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {hint && <p className="abp-hint">{hint}</p>}
    </div>
  );
}
