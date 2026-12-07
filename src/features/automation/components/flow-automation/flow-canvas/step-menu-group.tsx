"use client";

import { StepMenuOption } from "./step-menu-option";
import type {
  StepMenuGroup as StepMenuGroupData,
  StepMenuItem,
} from "@/automation/types/step-menu";

interface StepMenuGroupProps {
  group: StepMenuGroupData;
  /** Flat index of the group's first option. */
  start: number;
  listId: string;
  at: number;
  inPage: (n: number) => boolean;
  onHover: (index: number) => void;
  onPick: (item: StepMenuItem) => void;
}

/** A labelled column of options; hidden when none is on the shown page. */
export function StepMenuGroup({
  group,
  start,
  listId,
  at,
  inPage,
  onHover,
  onPick,
}: StepMenuGroupProps) {
  // On a paged menu, skip groups that have no option on this page so their
  // header does not sit above an empty space.
  if (!group.items.some((_, k) => inPage(start + k))) return null;
  return (
    <div className="ab-menu__col" role="group" aria-label={group.label}>
      <span className="ab-menu__group" aria-hidden="true">
        {group.label}
      </span>
      {group.items.map((item, k) => {
        const n = start + k;
        if (!inPage(n)) return null;
        return (
          <StepMenuOption
            key={item.id}
            item={item}
            index={n}
            listId={listId}
            active={n === at}
            onHover={onHover}
            onPick={onPick}
          />
        );
      })}
    </div>
  );
}
