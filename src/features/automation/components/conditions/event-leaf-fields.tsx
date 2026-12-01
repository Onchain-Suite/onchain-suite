"use client";

import { useMemo } from "react";

import { EventWhereRows } from "./event-where-rows";
import {
  PropertySelect,
  type PropertySelectOption,
} from "@/features/automation/components/flow-automation/property-select";
import type { ConditionCatalog } from "@/features/automation/types/condition-catalog";
import type { EventLeafDraft } from "@/features/automation/utils/conditions/condition-draft";

const OP_OPTIONS: PropertySelectOption[] = [
  { value: "happened", label: "happened" },
  { value: "not_happened", label: "did not happen" },
];

const SINCE_OPTIONS: PropertySelectOption[] = [
  { value: "entry", label: "since they entered" },
  { value: "days", label: "in the last…" },
];

/** Event, happened or not, since when, and optional payload filters. */
export function EventLeafFields({
  leaf,
  events,
  onChange,
  eventSince,
  allowNotHappened,
}: {
  leaf: EventLeafDraft;
  events: ConditionCatalog["events"];
  onChange: (next: EventLeafDraft) => void;
  eventSince: "entry" | "any" | "days";
  allowNotHappened: boolean;
}) {
  // `days` always shows the day count; a stored "entry" is moved to it on
  // the first edit so what is shown is what gets saved.
  const showDays =
    eventSince === "days" || (eventSince === "any" && leaf.since === "days");
  const eventOptions = useMemo<PropertySelectOption[]>(() => {
    if (!leaf.event || events.some((e) => e.value === leaf.event))
      return events;
    return [{ value: leaf.event, label: leaf.event }, ...events];
  }, [events, leaf.event]);

  return (
    <>
      <PropertySelect
        value={leaf.event}
        options={eventOptions}
        onChange={(event) => onChange({ ...leaf, event })}
        placeholder="Pick an event"
      />
      {allowNotHappened || eventSince === "any" ? (
        <div className="abp-pair">
          {allowNotHappened ? (
            <PropertySelect
              value={leaf.op}
              options={OP_OPTIONS}
              onChange={(op) =>
                onChange({
                  ...leaf,
                  op: op === "not_happened" ? op : "happened",
                })
              }
            />
          ) : null}
          {eventSince === "any" ? (
            <PropertySelect
              value={leaf.since}
              options={SINCE_OPTIONS}
              onChange={(since) =>
                onChange({
                  ...leaf,
                  since: since === "days" ? "days" : "entry",
                })
              }
            />
          ) : null}
        </div>
      ) : null}
      {showDays ? (
        <div className="cde-inline">
          {eventSince === "days" ? <span>in the last</span> : null}
          <input
            type="number"
            min={1}
            max={365}
            className="abp-input cde-days"
            aria-label="Number of days"
            value={leaf.sinceDays}
            onChange={(e) =>
              onChange({ ...leaf, since: "days", sinceDays: e.target.value })
            }
          />
          <span>days</span>
        </div>
      ) : null}

      <EventWhereRows
        rows={leaf.where}
        onChange={(where) => onChange({ ...leaf, where })}
      />
    </>
  );
}
