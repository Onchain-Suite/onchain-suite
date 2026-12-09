"use client";

import { memo } from "react";

import { FramePanel } from "@/components/reui/frame";

import { cn } from "@/lib/utils";

import { Port } from "../board/board-canvas";
import { groupPort, type ResourceGroup } from "@/integrations/utils/board";

export interface ResourceColumnProps {
  groups: ResourceGroup[];
  /** Groups the pointed-at key can reach; empty when no key is pointed at. */
  reach: ReadonlySet<string> | null;
  selected: string | null;
  onSelect: (group: string) => void;
}

/**
 * The right of the API board: what a key can reach, one node per group of
 * endpoints. Picking one opens its endpoints in the reference below.
 */
export const ResourceColumn = memo(function ResourceColumn({
  groups,
  reach,
  selected,
  onSelect,
}: ResourceColumnProps) {
  return (
    <div className="flex flex-col gap-2.5">
      {groups.map((g) => {
        const out = reach !== null && !reach.has(g.group);
        const on = selected === g.group;
        return (
          <FramePanel
            key={g.group}
            fit
            className={cn(
              "overflow-visible p-0 transition-[opacity,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
              out && "opacity-40",
              on && "border-primary"
            )}
          >
            <Port
              id={groupPort(g.group)}
              side="in"
              tone={out ? "muted" : "primary"}
            />
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onSelect(g.group)}
              className="flex w-full items-center justify-between gap-3 rounded-(--frame-panel-radius) px-3.5 py-3 text-left transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none"
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-sm font-semibold tracking-tight text-foreground">
                  {g.group}
                </span>
                <span className="text-xs text-muted-foreground">
                  {g.endpoints.length}{" "}
                  {g.endpoints.length === 1 ? "endpoint" : "endpoints"}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-xs tabular-nums">
                {g.reads > 0 ? (
                  <span className="rounded bg-info-bg px-1.5 py-0.5 text-info">
                    Read {g.reads}
                  </span>
                ) : null}
                {g.writes > 0 ? (
                  <span className="rounded bg-warning-bg px-1.5 py-0.5 text-warning">
                    Write {g.writes}
                  </span>
                ) : null}
              </span>
            </button>
          </FramePanel>
        );
      })}
    </div>
  );
});
