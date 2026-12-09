"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import type { TopicGroup } from "@/integrations/utils/developer";

export interface TopicPickerProps {
  pending: boolean;
  groups: TopicGroup[];
  /** The topic ids chosen so far. */
  events: string[];
  onToggle: (id: string) => void;
  /** Choose or clear every topic in one group. */
  onSetGroup: (ids: string[], on: boolean) => void;
  onRetry: () => void;
}

/**
 * The events an endpoint hears, one box per family (contact, email, …), each
 * with an All / None switch. Wide enough to read every description.
 */
export function TopicPicker({
  pending,
  groups,
  events,
  onToggle,
  onSetGroup,
  onRetry,
}: TopicPickerProps) {
  return pending ? (
    <div className="grid gap-3 sm:grid-cols-2" aria-hidden="true">
      <Skeleton className="h-28 rounded-lg" />
      <Skeleton className="h-28 rounded-lg" />
    </div>
  ) : groups.length === 0 ? (
    <div className="flex flex-col items-start gap-2 text-sm text-muted-foreground">
      Couldn&apos;t load the list of events.
      <Button size="sm" variant="outline" onClick={onRetry}>
        Retry
      </Button>
    </div>
  ) : (
    // CSS columns, not a grid: a grid row stretches every box to its tallest
    // neighbour, which left a short family (Loops, one event) as a tall empty
    // box beside Transactional email. Columns let each box keep its own height.
    <div className="gap-3 sm:columns-2">
      {groups.map((g) => {
        const ids = g.topics.map((t) => t.id);
        const all = ids.every((id) => events.includes(id));
        return (
          <fieldset
            key={g.group}
            className="mb-3 flex break-inside-avoid flex-col gap-2 rounded-lg border border-border px-3 pt-1 pb-3 last:mb-0"
          >
            <legend className="flex items-center gap-2 px-1 text-xs font-semibold text-foreground">
              {g.group}
              <button
                type="button"
                onClick={() => onSetGroup(ids, !all)}
                className="rounded px-1 text-xs font-normal text-primary transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none"
              >
                {all ? "None" : "All"}
              </button>
            </legend>
            {g.topics.map((t) => (
              <label
                key={t.id}
                className="flex cursor-pointer items-start gap-2 text-xs"
              >
                <input
                  type="checkbox"
                  checked={events.includes(t.id)}
                  onChange={() => onToggle(t.id)}
                  className="mt-0.5 size-3.5 shrink-0 accent-primary"
                />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <code className="font-mono text-xs text-foreground">
                    {t.id}
                  </code>
                  {t.desc ? (
                    <span className="text-muted-foreground">{t.desc}</span>
                  ) : null}
                </span>
              </label>
            ))}
          </fieldset>
        );
      })}
    </div>
  );
}
