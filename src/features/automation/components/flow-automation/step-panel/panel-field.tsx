"use client";

import { PROPERTY_HINT_CLASS, PROPERTY_LABEL_CLASS } from "../property-select";

/** A labelled block in the step panel: label, the control(s), a hint. */
export function PanelField({
  label,
  hint,
  optional,
  children,
}: {
  label: string;
  hint?: React.ReactNode;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className={PROPERTY_LABEL_CLASS}>
        {label}
        {optional ? " (optional)" : ""}
      </div>
      {children}
      {hint ? <p className={PROPERTY_HINT_CLASS}>{hint}</p> : null}
    </div>
  );
}
