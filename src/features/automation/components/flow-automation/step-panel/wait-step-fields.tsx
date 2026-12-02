"use client";

import { useId, useMemo } from "react";

import {
  PROPERTY_HINT_CLASS,
  PROPERTY_INPUT_CLASS,
  PROPERTY_LABEL_CLASS,
  PropertySelect,
} from "../property-select";
import { EventFilterFields } from "./event-filter-fields";
import { EventNameField } from "./event-name-field";
import { PanelField } from "./panel-field";
import { CONDITION_ERROR_CLASS } from "@/features/automation/components/conditions/condition-classes";
import { ConditionIssueList } from "@/features/automation/components/conditions/condition-issue-list";
import { SegmentedChoice } from "@/features/automation/components/conditions/segmented-choice";
import type { WaitMode } from "@/features/automation/contracts/data-steps";
import { useAppEventNames } from "@/features/automation/hooks/use-app-event-names";
import { useConditionCatalog } from "@/features/automation/hooks/use-condition-catalog";
import type { BuilderIssue } from "@/features/automation/utils/builder-issues";
import { readWhereList } from "@/features/automation/utils/data-steps/event-filters";
import { sortIssuesByField } from "@/features/automation/utils/data-steps/step-issues";
import {
  BUILT_IN_WAIT_EVENTS,
  isBuiltInWaitEvent,
  maxWaitDays,
  readWaitForMode,
  readWaitMode,
  UNTIL_EVENT_UNITS,
  waitIssueField,
  waitTooLong,
} from "@/features/automation/utils/data-steps/wait-config";
import {
  WAIT_UNITS,
  type WaitUnit,
  writeWait,
} from "@/features/automation/utils/wait-duration";

/** What an older backend's wait can wake on (its `waitFor` options). */
const LEGACY_WAIT_EVENTS = BUILT_IN_WAIT_EVENTS.filter((e) =>
  [
    "segment_entered",
    "form_submitted",
    "email_opened",
    "onchain_event",
  ].includes(e.value)
);

const MODES: { value: WaitMode; label: string }[] = [
  { value: "duration", label: "A fixed time" },
  { value: "until_event", label: "Until an event happens" },
];

/**
 * Wait: a fixed time, or until the contact does something. Waiting for an
 * event gives the step two handles on the canvas, "Did it" and "Didn't
 * happen in time", which is how a journey says "if they have not finished
 * their passport in 2 days, nudge them".
 */
export function WaitStepFields({
  data,
  issues,
  outlets,
  onChange,
  onMode,
}: {
  data: Record<string, unknown>;
  /** This step's issues. */
  issues: readonly BuilderIssue[];
  /** Which of the two paths have something on them (until-event only). */
  outlets: { matched: boolean; timeout: boolean };
  onChange: (patch: Record<string, unknown>) => void;
  onMode: (mode: WaitMode) => void;
}) {
  const id = useId();
  const mode = readWaitMode(data);
  const untilEvent = mode === "until_event";
  const { amount, unit } = readWaitForMode(data, mode);
  const units = untilEvent ? UNTIL_EVENT_UNITS : WAIT_UNITS;
  const waitFor = typeof data.waitFor === "string" ? data.waitFor : "";
  const builtIn = isBuiltInWaitEvent(waitFor);
  const tooLong = waitTooLong(data);

  const appEvents = useAppEventNames();
  // An older backend wakes a wait only on its four built-in events, and takes
  // no filter; a v2.5 one adds your own app events.
  const { supportsConditions } = useConditionCatalog();
  const eventOptions = useMemo(() => {
    const seen = new Set(BUILT_IN_WAIT_EVENTS.map((e) => e.value));
    return [
      ...BUILT_IN_WAIT_EVENTS,
      ...appEvents
        .filter((name) => !seen.has(name))
        .map((name) => ({ value: name, label: name })),
    ];
  }, [appEvents]);
  const filter = useMemo(() => readWhereList(data.filter), [data.filter]);
  const { byField, step } = useMemo(
    () =>
      sortIssuesByField(
        issues,
        (key) => waitIssueField(key, ""),
        (code) => waitIssueField("", code)
      ),
    [issues]
  );

  const length = amount
    ? `${amount} ${amount === "1" ? unit.slice(0, -1) : unit}`
    : "";

  return (
    <div className="space-y-4">
      <ConditionIssueList issues={step} />
      <PanelField label="Wait for">
        <SegmentedChoice
          label="Wait for"
          value={mode}
          options={MODES}
          onChange={onMode}
        />
        <ConditionIssueList issues={byField.get("mode")} />
      </PanelField>

      {untilEvent && !supportsConditions ? (
        <PanelField label="The event">
          <PropertySelect
            value={waitFor}
            options={LEGACY_WAIT_EVENTS}
            onChange={(next) => onChange({ waitFor: next, filter: undefined })}
            placeholder="Pick an event"
          />
          <ConditionIssueList issues={byField.get("waitFor")} />
        </PanelField>
      ) : untilEvent ? (
        <EventNameField
          label="The event"
          value={waitFor}
          options={eventOptions}
          onChange={(next) =>
            onChange(
              isBuiltInWaitEvent(next)
                ? { waitFor: next, filter: undefined }
                : { waitFor: next }
            )
          }
          hint="One your app sends, or a built-in one like a list join. Type a name to use one not sent yet."
        >
          <ConditionIssueList issues={byField.get("waitFor")} />
        </EventNameField>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-2">
          <label className={PROPERTY_LABEL_CLASS} htmlFor={id}>
            {untilEvent ? "Wait up to" : "How long"}
          </label>
          <input
            id={id}
            type="number"
            min={1}
            className={PROPERTY_INPUT_CLASS}
            value={amount}
            placeholder="2"
            onChange={(e) => onChange(writeWait(e.target.value, unit))}
          />
        </div>
        <div className="space-y-2">
          <span className={PROPERTY_LABEL_CLASS} aria-hidden="true">
            &nbsp;
          </span>
          <PropertySelect
            value={unit}
            options={units.map((u) => ({ value: u, label: u }))}
            onChange={(next) =>
              onChange(writeWait(amount || "1", next as WaitUnit))
            }
          />
        </div>
      </div>
      {tooLong ? (
        <p className={CONDITION_ERROR_CLASS} role="alert">
          {untilEvent
            ? `A wait for an event can last at most ${maxWaitDays(mode)} days.`
            : `A wait can last at most ${maxWaitDays(mode)} days.`}
        </p>
      ) : null}
      <ConditionIssueList issues={byField.get("duration")} />

      {untilEvent && supportsConditions && waitFor && !builtIn ? (
        <PanelField
          label="Only if the event has"
          optional
          hint="Filters read the event's properties, e.g. tier or stamp.tier."
        >
          <EventFilterFields
            value={filter}
            onChange={(next) =>
              onChange({ filter: next.length ? next : undefined })
            }
            addLabel="Add a property filter"
          />
        </PanelField>
      ) : null}
      {untilEvent && builtIn ? (
        <p className={PROPERTY_HINT_CLASS}>
          Built-in events carry no properties, so they take no filter.
        </p>
      ) : null}
      <ConditionIssueList issues={byField.get("filter")} />

      {untilEvent ? (
        <div className="space-y-1.5">
          <p className={PROPERTY_HINT_CLASS}>
            <span className="font-medium text-emerald-600 dark:text-emerald-400">
              Did it
            </span>{" "}
            (left handle): the moment the event arrives, they move on down this
            path.
            {outlets.matched
              ? ""
              : " Nothing is connected yet, so the journey ends for them there."}
          </p>
          <p className={PROPERTY_HINT_CLASS}>
            <span className="font-medium text-orange-600 dark:text-orange-400">
              Didn&apos;t happen in time
            </span>{" "}
            (right handle): if {length || "the wait"} passes without it, they
            take this path instead.
            {outlets.timeout || !outlets.matched
              ? ""
              : " Nothing is connected yet, so they carry on down Did it."}
          </p>
        </div>
      ) : (
        <p className={PROPERTY_HINT_CLASS}>
          Everyone waits here this long before the next step. The clock starts
          when they reach it.
        </p>
      )}
    </div>
  );
}
