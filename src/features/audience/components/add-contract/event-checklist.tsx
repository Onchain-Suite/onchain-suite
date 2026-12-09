"use client";

import { Checkbox } from "@/components/ui/checkbox";

import type { ExplorerEvent } from "@/audience/contracts";
import { typedSignature } from "@/audience/utils/contract-index";

export interface EventChecklistProps {
  events: ExplorerEvent[];
  selected: string[];
  onToggle: (topic0: string, on: boolean) => void;
  onAll: (on: boolean) => void;
}

const shortTopic = (topic: string) =>
  `${topic.slice(0, 10)}…${topic.slice(-6)}`;

/** Every event in the ABI, all chosen by default, with its typed signature and topic0. */
export function EventChecklist({
  events,
  selected,
  onToggle,
  onAll,
}: EventChecklistProps) {
  const chosen = new Set(selected);
  const all = selected.length === events.length;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {selected.length} of {events.length} event
          {events.length === 1 ? "" : "s"} chosen
        </span>
        <button
          type="button"
          className="font-medium text-foreground underline-offset-2 transition-colors hover:underline"
          onClick={() => onAll(!all)}
        >
          {all ? "Clear all" : "Select all"}
        </button>
      </div>
      <ul className="flex max-h-64 flex-col divide-y divide-border overflow-y-auto rounded-lg border border-border">
        {events.map((event) => {
          const id = `add-contract-event-${event.topic0}`;
          return (
            <li
              key={event.topic0}
              className="flex items-start gap-3 px-3 py-2.5"
            >
              <Checkbox
                id={id}
                checked={chosen.has(event.topic0)}
                onCheckedChange={(v) => onToggle(event.topic0, v === true)}
                className="mt-0.5"
              />
              <label
                htmlFor={id}
                className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5"
              >
                <span className="text-sm font-medium text-foreground">
                  {event.name}
                </span>
                <span
                  className="truncate font-mono text-xs text-muted-foreground"
                  title={typedSignature(event)}
                >
                  {typedSignature(event)}
                </span>
                <span
                  className="font-mono text-xs text-muted-foreground"
                  title={event.topic0}
                >
                  topic0 {shortTopic(event.topic0)}
                  {event.actor ? ` · wallet: ${event.actor}` : ""}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
