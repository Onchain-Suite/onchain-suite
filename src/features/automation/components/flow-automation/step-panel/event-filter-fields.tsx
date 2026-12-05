"use client";

import { useState } from "react";

import "@/automation/components/conditions/condition-editor.css";
import { EventWhereRows } from "@/automation/components/conditions/event-where-rows";
import type { EventWhere } from "@/automation/contracts";
import {
  type WhereDraft,
  whereToDraft,
  whereToNode,
} from "@/automation/utils/conditions/condition-draft";

/** Rows left completely blank are an unfinished click, not a filter. */
const toWire = (rows: WhereDraft[]): EventWhere[] =>
  rows
    .filter((w) => w.path.trim() !== "" || w.value.trim() !== "")
    .map(whereToNode);

export interface EventFilterFieldsProps {
  value: readonly EventWhere[];
  onChange: (next: EventWhere[]) => void;
  addLabel?: string;
}

/**
 * Filters on an event's properties, controlled by the stored list. Rows keep
 * their own ids and half-typed values here, so the node stores only what the
 * backend reads (the same split as `ConditionEditor`).
 */
export function EventFilterFields({
  value,
  onChange,
  addLabel,
}: EventFilterFieldsProps) {
  const valueKey = JSON.stringify(value);
  const [state, setState] = useState(() => ({
    rows: value.map(whereToDraft),
    key: valueKey,
  }));
  let { rows } = state;
  if (state.key !== valueKey) {
    rows = value.map(whereToDraft);
    setState({ rows, key: valueKey });
  }

  const commit = (next: WhereDraft[]) => {
    const wire = toWire(next);
    setState({ rows: next, key: JSON.stringify(wire) });
    onChange(wire);
  };

  return <EventWhereRows rows={rows} onChange={commit} addLabel={addLabel} />;
}
