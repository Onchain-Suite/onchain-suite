"use client";

export interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}

/** A switch on a row with its label. */
export function Toggle({ label, checked, onChange }: ToggleProps) {
  return (
    <div className="abp-toggle">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className="abp-switch"
        onClick={() => onChange(!checked)}
      >
        <span aria-hidden="true" />
      </button>
    </div>
  );
}
