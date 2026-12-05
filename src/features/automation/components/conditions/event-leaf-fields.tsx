"use client";

import { useState } from "react";

import { EventWhereRows } from "./event-where-rows";
import {
  PropertySelect,
  type PropertySelectOption,
} from "@/automation/components/flow-automation/property-select";
import { EventNameInput } from "@/automation/components/flow-automation/step-panel/event-name-field";
import type { ConditionCatalog } from "@/automation/types/condition-catalog";
import type { EventLeafDraft } from "@/automation/utils/conditions/condition-draft";
import { checkEventName } from "@/automation/utils/conditions/event-name";

const OP_OPTIONS: PropertySelectOption[] = [
  { value: "happened", label: "happened" },
  { value: "not_happened", label: "did not happen" },
];

const SINCE_OPTIONS: PropertySelectOption[] = [
  { value: "entry", label: "since they entered" },
  { value: "days", label: "in the last…" },
];

export interface EventLeafFieldsProps {
  leaf: EventLeafDraft;
  events: ConditionCatalog["events"];
  onChange: (next: EventLeafDraft) => void;
  eventSince: "entry" | "any" | "days";
  allowNotHappened: boolean;
}

/** Event, happened or not, since when, and optional payload filters. */
export function EventLeafFields({
  leaf,
  events,
  onChange,
  eventSince,
  allowNotHappened,
}: EventLeafFieldsProps) {
  // `days` always shows the day count; a stored "entry" is moved to it on
  // the first edit so what is shown is what gets saved.
  const showDays =
    eventSince === "days" || (eventSince === "any" && leaf.since === "days");

  // What is in the box. Only a name the backend would accept reaches the
  // draft; an invalid one stays here with its error and is never saved.
  const [typed, setTyped] = useState(leaf.event);
  const [seen, setSeen] = useState(leaf.event);
  if (leaf.event !== seen) {
    // The rule changed from outside (a reset, a server reload): show it.
    setSeen(leaf.event);
    setTyped(leaf.event);
  }
  const check = checkEventName(typed);
  const notReceived =
    check.ok &&
    check.name !== "" &&
    !events.some((e) => e.value.toLowerCase() === check.name);

  const typeName = (raw: string) => {
    const next = checkEventName(raw);
    setTyped(next.ok ? next.name : raw);
    if (next.ok && next.name !== leaf.event) {
      onChange({ ...leaf, event: next.name });
    }
  };

  return (
    <>
      <EventNameInput
        ariaLabel="Event name"
        value={typed}
        options={events}
        onChange={typeName}
        placeholder="Pick or type an event"
        invalid={!check.ok}
      />
      {check.ok ? null : (
        <p className="abp-error" role="alert">
          {check.error}
        </p>
      )}
      {notReceived ? <p className="abp-hint">Not received yet</p> : null}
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
