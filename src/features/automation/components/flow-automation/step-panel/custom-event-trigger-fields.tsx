"use client";

import { useMemo } from "react";

import { ConditionIssueList } from "@/automation/components/conditions/condition-issue-list";
import { EventFilterFields } from "@/automation/components/flow-automation/step-panel/event-filter-fields";
import { EventNameField } from "@/automation/components/flow-automation/step-panel/event-name-field";
import { Field } from "@/automation/components/flow-automation/step-panel/panel-ui";
import { useAppEventNames } from "@/automation/hooks/use-app-event-names";
import type { BuilderIssue } from "@/automation/utils/builder-issues";
import {
  readWhereList,
  toTriggerFilters,
} from "@/automation/utils/data-steps/event-filters";
import { sortIssuesByField } from "@/automation/utils/data-steps/step-issues";

const FIELD_OF: Record<string, string> = {
  event: "event",
  eventNames: "event",
  filters: "filters",
};

/**
 * `eventNames` is the list form of the same choice. When it only mirrors the
 * old name, it follows the new one, so the trigger never keeps matching a
 * name that is no longer on screen; a list set up by hand (several names) is
 * left alone.
 */
const writeEvent = (
  data: Record<string, unknown>,
  next: string
): Record<string, unknown> => {
  const prev = typeof data.event === "string" ? data.event.trim() : "";
  const names = Array.isArray(data.eventNames) ? data.eventNames : [];
  const mirrors =
    names.length === 0 || (names.length === 1 && names[0] === prev);
  if (!mirrors) return { event: next };
  return { event: next, eventNames: next.trim() ? [next.trim()] : [] };
};

export interface CustomEventTriggerFieldsProps {
  data: Record<string, unknown>;
  issues: readonly BuilderIssue[];
  onChange: (patch: Record<string, unknown>) => void;
}

/**
 * The custom-event trigger: which event your app sends (`POST /events`), and
 * optionally which of its properties it must carry. Blank means any event.
 */
export function CustomEventTriggerFields({
  data,
  issues,
  onChange,
}: CustomEventTriggerFieldsProps) {
  const names = useAppEventNames();
  const options = useMemo(
    () => names.map((name) => ({ value: name, label: name })),
    [names]
  );
  const event = typeof data.event === "string" ? data.event : "";
  const filters = useMemo(() => readWhereList(data.filters), [data.filters]);
  const { byField, step } = useMemo(
    () => sortIssuesByField(issues, (k) => FIELD_OF[k] ?? null),
    [issues]
  );

  return (
    <>
      <ConditionIssueList issues={step} />
      <EventNameField
        label="Event"
        optional
        value={event}
        options={options}
        onChange={(next) => onChange(writeEvent(data, next))}
        hint={
          options.length === 0
            ? "Type the name your app sends. Leave it blank to start on any event."
            : "Pick one your app has sent, or type a new name. Blank starts on any event."
        }
      >
        <ConditionIssueList issues={byField.get("event")} />
      </EventNameField>
      <Field
        label="Only when the event has"
        optional
        hint="Filters read the event's properties: tier, or stamp.tier for a nested one."
      >
        <EventFilterFields
          value={filters}
          onChange={(next) => onChange({ filters: toTriggerFilters(next) })}
          addLabel="Add a property filter"
        />
        <ConditionIssueList issues={byField.get("filters")} />
      </Field>
    </>
  );
}
