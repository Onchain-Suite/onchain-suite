"use client";

import { Search01Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import { StepMenuGroup } from "./step-menu-group";
import { StepMenuPager } from "./step-menu-pager";
import { useStepMenu } from "@/automation/hooks/use-step-menu";
import type { StepMenuGroup as StepMenuGroupData } from "@/automation/types/step-menu";

const MagnifyingGlassIcon = hugeicon(Search01Icon, "MagnifyingGlassIcon");

export type { StepMenuGroup, StepMenuItem } from "@/automation/types/step-menu";

export interface StepMenuProps {
  title: string;
  placeholder: string;
  groups: StepMenuGroupData[];
  onPick: (id: string) => void;
  paginate?: boolean;
}

/**
 * The step and trigger pickers: search on top, the catalogue below. Two or
 * more groups with more than a handful of options show as columns, so the
 * whole catalogue is visible at once. Focus stays in the search box: up and
 * down move through the options, left and right jump columns, Enter picks.
 *
 * With `paginate`, the catalogue is split into pages (the trigger picker,
 * which has a long fixed list). The highlighted option always sits on the
 * shown page, so the arrow keys page through it and left/right step pages.
 */
export function StepMenu({
  title,
  placeholder,
  groups,
  onPick,
  paginate = false,
}: StepMenuProps) {
  const m = useStepMenu({ groups, paginate, onPick });

  return (
    <div className="ab-menu" role="dialog" aria-label={title}>
      <div className="ab-menu__search">
        <MagnifyingGlassIcon aria-hidden="true" />
        <input
          ref={m.inputRef}
          value={m.q}
          onChange={(e) => m.setQuery(e.target.value)}
          placeholder={placeholder}
          aria-label={`Search ${title.toLowerCase()}`}
          role="combobox"
          aria-expanded
          aria-autocomplete="list"
          aria-controls={m.listId}
          aria-activedescendant={
            m.at >= 0 && m.at < m.total ? `${m.listId}-${m.at}` : undefined
          }
          onKeyDown={m.onKeyDown}
        />
        <kbd>esc</kbd>
      </div>
      <div
        className={`ab-menu__list${m.columns ? " ab-menu__list--cols" : ""}`}
        role="listbox"
        id={m.listId}
        aria-label={title}
      >
        {m.total === 0 && (
          <p className="ab-menu__none">Nothing matches &ldquo;{m.q}&rdquo;</p>
        )}
        {m.shown.map((g, gi) => (
          <StepMenuGroup
            key={g.label}
            group={g}
            start={m.starts[gi]}
            listId={m.listId}
            at={m.at}
            inPage={m.inPage}
            onHover={m.setAt}
            onPick={m.pick}
          />
        ))}
      </div>
      {m.pages.paged && (
        <StepMenuPager pages={m.pages} total={m.total} onPage={m.toPage} />
      )}
    </div>
  );
}
