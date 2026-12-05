"use client";

import { Cancel01Icon, Search01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";

export interface DirectorySearchProps {
  value: string;
  onChange: (value: string) => void;
  /** The field's accessible name ("Search sources"). */
  label: string;
  placeholder: string;
}

/** The search box over a directory: one field that spans every category. */
export function DirectorySearch({
  value,
  onChange,
  label,
  placeholder,
}: DirectorySearchProps) {
  return (
    <div className="flex h-11 items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 focus-within:border-primary focus-within:ring-[3px] focus-within:ring-primary/15">
      <Icon icon={Search01Icon} className="size-4 shrink-0 text-ink-tertiary" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
        aria-label={label}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-ink-tertiary"
      />
      {value.trim() ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="inline-flex size-[22px] shrink-0 items-center justify-center rounded-full bg-tint-hover text-ink-tertiary hover:text-foreground"
        >
          <Icon icon={Cancel01Icon} className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}
