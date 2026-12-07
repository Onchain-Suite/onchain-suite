"use client";

import { EventWhereRows } from "./event-where-rows";
import { PropertySelect } from "@/automation/components/flow-automation/property-select";
import { EventNameInput } from "@/automation/components/flow-automation/step-panel/event-name-field";
import {
  EVENT_OP_OPTIONS,
  EVENT_SINCE_OPTIONS,
} from "@/automation/constants/conditions";
import { useEventLeafDraft } from "@/automation/hooks/use-event-leaf-draft";
import type { ConditionCatalog } from "@/automation/types/condition-catalog";
import type { EventLeafDraft } from "@/automation/utils/conditions/condition-draft";
import {
  type ConditionEventSince,
  showsDayCount,
} from "@/automation/utils/conditions/event-leaf";

export interface EventLeafFieldsProps {
  leaf: EventLeafDraft;
  events: ConditionCatalog["events"];
  onChange: (next: EventLeafDraft) => void;
  eventSince: ConditionEventSince;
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
  const showDays = showsDayCount(eventSince, leaf.since);
  const { text, check, notReceived, typeName } = useEventLeafDraft({
    leaf,
    events,
    onChange,
  });

  return (
    <>
      <EventNameInput
        ariaLabel="Event name"
        value={text}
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
              options={EVENT_OP_OPTIONS}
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
              options={EVENT_SINCE_OPTIONS}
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
