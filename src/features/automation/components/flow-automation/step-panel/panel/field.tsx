import type { ReactNode } from "react";

export interface FieldProps {
  label: ReactNode;
  optional?: boolean;
  hint?: ReactNode;
  /** A small link on the label's row, e.g. "Change". */
  action?: ReactNode;
  children: ReactNode;
}

/** A label, the control, and an optional hint, stacked. */
export function Field({ label, optional, hint, action, children }: FieldProps) {
  const text = (
    <span className="abp-label">
      {label}
      {optional && <i> (optional)</i>}
    </span>
  );
  return (
    <div className="abp-field">
      {action ? (
        <span className="abp-field__head">
          {text}
          {action}
        </span>
      ) : (
        text
      )}
      {children}
      {hint && <p className="abp-hint">{hint}</p>}
    </div>
  );
}
