"use client";

import { type MouseEvent, type ReactNode, useCallback, useState } from "react";

export interface FilterGroup {
  id: string;
  label: string;
  count: number;
  /** The group, rendered on the server: this leaf only shows or hides it. */
  content: ReactNode;
}

export interface IntegrationFilterProps {
  groups: FilterGroup[];
  /** Id of the element the chips control, for aria-controls. */
  controls: string;
}

const ALL = "all";

/**
 * Category chips over the integration groups. The groups are server-rendered
 * and passed in; this only toggles `hidden` on their wrappers, so a click
 * never re-renders a tile. With scripting off the chips are hidden by CSS
 * (support.css, `scripting: none`) and every group shows.
 */
export function IntegrationFilter({
  groups,
  controls,
}: IntegrationFilterProps) {
  const [active, setActive] = useState(ALL);
  const total = groups.reduce((n, g) => n + g.count, 0);

  const onPick = useCallback((e: MouseEvent<HTMLButtonElement>) => {
    setActive(e.currentTarget.dataset.group ?? ALL);
  }, []);

  const chips = [{ id: ALL, label: "All", count: total }, ...groups];

  return (
    <>
      <div
        className="sp-chips"
        role="group"
        aria-label="Show integrations by category"
      >
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            className="btn"
            data-group={c.id}
            aria-pressed={active === c.id}
            aria-controls={controls}
            onClick={onPick}
          >
            {c.label} <span className="sp-chip-n">{c.count}</span>
          </button>
        ))}
      </div>

      <div id={controls} className="sp-groups">
        {groups.map((g) => (
          <div key={g.id} hidden={active !== ALL && active !== g.id}>
            {g.content}
          </div>
        ))}
      </div>
    </>
  );
}
