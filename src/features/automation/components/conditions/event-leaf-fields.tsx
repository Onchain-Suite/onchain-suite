"use client";

import { useMemo } from "react";

import {
  CONDITION_INLINE_CLASS,
  CONDITION_PAIR_CLASS,
} from "./condition-classes";
import { EventWhereRows } from "./event-where-rows";
import {
  PROPERTY_INPUT_CLASS,
  PropertySelect,
  type PropertySelectOption,
} from "@/features/automation/components/flow-automation/property-select";
import { EventNameField } from "@/features/automation/components/flow-automation/step-panel/event-name-field";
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

/**
 * Event, happened or not, since when, and optional payload filters. The
 * event is picked from what the workspace has sent or typed: a journey is
 * often built before the app sends its first `passport_completed`.
 */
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
  const eventOptions = useMemo(
    () => events.map((e) => ({ value: e.value, label: e.label })),
    [events]
  );

  return (
    <>
      <EventNameField
        label="Event"
        hideLabel
        value={leaf.event}
        options={eventOptions}
        onChange={(event) => onChange({ ...leaf, event })}
        placeholder="Pick or type an event"
      />
      {allowNotHappened || eventSince === "any" ? (
        <div
          className={
            allowNotHappened && eventSince === "any"
              ? CONDITION_PAIR_CLASS
              : undefined
          }
        >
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
        <div className={CONDITION_INLINE_CLASS}>
          {eventSince === "days" ? <span>in the last</span> : null}
          <input
            type="number"
            min={1}
            max={365}
            className={`${PROPERTY_INPUT_CLASS} w-20 py-1.5 text-center`}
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
