"use client";

import "@/automation/components/conditions/condition-editor.css";
import { EventWhereRows } from "@/automation/components/conditions/event-where-rows";
import type { EventWhere } from "@/automation/contracts";
import { useEventFilterRows } from "@/automation/hooks/use-event-filter-rows";

export interface EventFilterFieldsProps {
  value: readonly EventWhere[];
  onChange: (next: EventWhere[]) => void;
  addLabel?: string;
}

/**
 * Filters on an event's properties, controlled by the stored list. Rows keep
 * their own ids and half-typed values (the same split as `ConditionEditor`).
 */
export function EventFilterFields({
  value,
  onChange,
  addLabel,
}: EventFilterFieldsProps) {
  const { rows, commit } = useEventFilterRows(value, onChange);
  return <EventWhereRows rows={rows} onChange={commit} addLabel={addLabel} />;
}
