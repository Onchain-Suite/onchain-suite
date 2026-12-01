"use client";

import { Cancel01Icon } from "@hugeicons/core-free-icons";

import {
  PropertySelect,
  type PropertySelectOption,
} from "@/features/automation/components/flow-automation/property-select";
import type { EventWhereOp } from "@/features/automation/contracts/conditions";
import {
  emptyWhere,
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

/**
 * "where stamp.tier is gold" rows: filters on an event's properties. Shared
 * by event rules in a condition, the custom-event trigger and the
 * wait-until-event, which all filter with the same operators.
 */
export function EventWhereRows({
  rows,
  onChange,
  addLabel = "Add a filter on the event",
}: {
  rows: WhereDraft[];
  onChange: (next: WhereDraft[]) => void;
  addLabel?: string;
}) {
  const setWhere = (id: string, patch: Partial<WhereDraft>) =>
    onChange(rows.map((w) => (w.id === id ? { ...w, ...patch } : w)));

  return (
    <>
      {rows.map((w) => (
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
            onClick={() => onChange(rows.filter((x) => x.id !== w.id))}
          >
            <Icon icon={Cancel01Icon} className="size-3.5" />
          </button>
        </div>
      ))}
      {rows.length < MAX_WHERE_FILTERS ? (
        <button
          type="button"
          className="abp-link"
          onClick={() => onChange([...rows, emptyWhere()])}
        >
          {addLabel}
        </button>
      ) : null}
    </>
  );
}
