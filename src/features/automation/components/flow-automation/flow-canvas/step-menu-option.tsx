"use client";

import { memo } from "react";

import type { StepMenuItem } from "@/automation/types/step-menu";

interface StepMenuOptionProps {
  item: StepMenuItem;
  /** Position in the flat, filtered list. */
  index: number;
  listId: string;
  active: boolean;
  onHover: (index: number) => void;
  onPick: (item: StepMenuItem) => void;
}

/** One pickable option; disabled ones show why instead of their hint. */
export const StepMenuOption = memo(function StepMenuOption({
  item,
  index,
  listId,
  active,
  onHover,
  onPick,
}: StepMenuOptionProps) {
  return (
    <button
      id={`${listId}-${index}`}
      type="button"
      role="option"
      aria-selected={active}
      aria-disabled={!!item.disabledReason}
      disabled={!!item.disabledReason}
      tabIndex={-1}
      className={active ? "is-on" : undefined}
      onMouseEnter={() => onHover(index)}
      onClick={() => onPick(item)}
    >
      <span className="ab-menu__ic">{item.icon}</span>
      <span>
        <b>{item.label}</b>
        <em>{item.disabledReason ?? item.hint}</em>
      </span>
    </button>
  );
});
