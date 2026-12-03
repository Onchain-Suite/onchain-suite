"use client";

import { CONDITION_LINK_CLASS } from "./condition-classes";
import { RemoveRowButton } from "./remove-row-button";
import {
  PROPERTY_INPUT_CLASS,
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
    <div className="space-y-2">
      {rows.map((w) => (
        <div key={w.id} className="space-y-1.5 rounded-lg bg-muted/40 p-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-muted-foreground">where</span>
            <input
              className={`${PROPERTY_INPUT_CLASS} py-1.5 font-mono`}
              aria-label="Property path"
              placeholder="stamp.tier"
              value={w.path}
              onChange={(e) => setWhere(w.id, { path: e.target.value })}
            />
            <RemoveRowButton
              label="Remove filter"
              onClick={() => onChange(rows.filter((x) => x.id !== w.id))}
            />
          </div>
          <div
            className={w.op === "exists" ? undefined : "grid grid-cols-2 gap-2"}
          >
            <PropertySelect
              value={w.op}
              options={WHERE_OP_OPTIONS}
              onChange={(op) => setWhere(w.id, { op: op as EventWhereOp })}
            />
            {w.op === "exists" ? null : (
              <input
                className={`${PROPERTY_INPUT_CLASS} py-1.5`}
                aria-label="Filter value"
                placeholder={isListWhereOp(w.op) ? "gold, silver" : "Value"}
                value={w.value}
                onChange={(e) => setWhere(w.id, { value: e.target.value })}
              />
            )}
          </div>
        </div>
      ))}
      {rows.length < MAX_WHERE_FILTERS ? (
        <button
          type="button"
          className={CONDITION_LINK_CLASS}
          onClick={() => onChange([...rows, emptyWhere()])}
        >
          + {addLabel}
        </button>
      ) : null}
    </div>
  );
}
