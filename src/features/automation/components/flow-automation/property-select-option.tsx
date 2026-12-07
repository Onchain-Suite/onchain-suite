"use client";

import { Tick02Icon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";

import type { PropertySelectOption } from "@/automation/types/property-select";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");

interface PropertySelectOptionRowProps {
  option: PropertySelectOption;
  index: number;
  selected: boolean;
  active: boolean;
  onHover: (index: number) => void;
  onCommit: (index: number) => void;
}

/** One row of the open listbox. */
export const PropertySelectOptionRow = memo(function PropertySelectOptionRow({
  option,
  index,
  selected,
  active,
  onHover,
  onCommit,
}: PropertySelectOptionRowProps) {
  return (
    <li
      role="option"
      aria-selected={selected}
      onMouseEnter={() => onHover(index)}
      onClick={() => onCommit(index)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onCommit(index);
        }
      }}
      className={`flex cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-[13px] transition-colors ${
        active ? "bg-primary/10 text-foreground" : "text-muted-foreground"
      } ${selected ? "font-medium text-foreground" : ""}`}
    >
      <span className="min-w-0 flex-1 truncate">
        {option.label}
        {option.hint ? (
          <span className="ml-1 text-[11px] text-muted-foreground/70">
            {option.hint}
          </span>
        ) : null}
      </span>
      {selected ? (
        <CheckIcon
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-primary"
        />
      ) : null}
    </li>
  );
});
