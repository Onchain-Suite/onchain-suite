"use client";

export interface SegOption<T extends string> {
  v: T;
  label: string;
}

export interface SegProps<T extends string> {
  label: string;
  value: T;
  options: SegOption<T>[];
  onChange: (v: T) => void;
}

/** Two to four mutually exclusive choices, side by side. */
export function Seg<T extends string>({
  label,
  value,
  options,
  onChange,
}: SegProps<T>) {
  return (
    <div className="abp-field">
      <span className="abp-label">{label}</span>
      <div className="abp-seg" role="radiogroup" aria-label={label}>
        {options.map((o) => (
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
    </div>
  );
}
