"use client";

import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { useMemo } from "react";

import {
  PropertySelect,
  type PropertySelectOption,
} from "@/features/automation/components/flow-automation/property-select";
import type { EventWhereOp } from "@/features/automation/contracts/conditions";
import type { ConditionCatalog } from "@/features/automation/types/condition-catalog";
import {
  emptyWhere,
  type EventLeafDraft,
  type WhereDraft,
} from "@/features/automation/utils/conditions/condition-draft";
import {
  isListWhereOp,
  WHERE_OP_LABELS,
  WHERE_OPS,
} from "@/features/automation/utils/conditions/field-operators";
import { Icon } from "@/shared/components/common/hugeicon";

/** The backend's cap on payload filters per event rule. */
const MAX_WHERE_FILTERS = 10;

const WHERE_OP_OPTIONS: PropertySelectOption[] = WHERE_OPS.map((op) => ({
  value: op,
  label: WHERE_OP_LABELS[op],
}));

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

  const setWhere = (id: string, patch: Partial<WhereDraft>) =>
    onChange({
      ...leaf,
      where: leaf.where.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    });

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

      {leaf.where.map((w) => (
        <div key={w.id} className="cde-where">
          <span className="cde-where__lead">where</span>
          <input
            className="abp-input abp-mono"
            aria-label="Payload path"
            placeholder="stamp.tier"
            value={w.path}
            onChange={(e) => setWhere(w.id, { path: e.target.value })}
          />
          <PropertySelect
            value={w.op}
            options={WHERE_OP_OPTIONS}
            onChange={(op) => setWhere(w.id, { op: op as EventWhereOp })}
          />
          {w.op === "exists" ? (
            <span />
          ) : (
            <input
              className="abp-input"
              aria-label="Filter value"
              placeholder={isListWhereOp(w.op) ? "gold, silver" : "Value"}
              value={w.value}
              onChange={(e) => setWhere(w.id, { value: e.target.value })}
            />
          )}
          <button
            type="button"
            className="abp-x"
            aria-label="Remove filter"
            onClick={() =>
              onChange({
                ...leaf,
                where: leaf.where.filter((x) => x.id !== w.id),
              })
            }
          >
            <Icon icon={Cancel01Icon} className="size-3.5" />
          </button>
        </div>
      ))}
      {leaf.where.length < MAX_WHERE_FILTERS ? (
        <button
          type="button"
          className="abp-link"
          onClick={() =>
            onChange({ ...leaf, where: [...leaf.where, emptyWhere()] })
          }
        >
          Add a filter on the event
        </button>
      ) : null}
    </>
  );
}
