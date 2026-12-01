"use client";

import { useId, useMemo } from "react";

import { ConditionIssueList } from "@/features/automation/components/conditions/condition-issue-list";
import { PropertySelect } from "@/features/automation/components/flow-automation/property-select";
import { EventFilterFields } from "@/features/automation/components/flow-automation/step-panel/event-filter-fields";
import { EventNameField } from "@/features/automation/components/flow-automation/step-panel/event-name-field";
import { Field } from "@/features/automation/components/flow-automation/step-panel/panel-ui";
import type { WaitMode } from "@/features/automation/contracts/data-steps";
import { useAppEventNames } from "@/features/automation/hooks/use-app-event-names";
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

const MODES: { v: WaitMode; label: string }[] = [
  { v: "duration", label: "A fixed time" },
  { v: "until_event", label: "Until an event happens" },
];

/**
 * Wait: a fixed time, or until the contact does something. Waiting for an
 * event forks the step into "Did it" and "Didn't happen in time", which is
 * how a journey says "if they have not finished their passport in 2 days,
 * nudge them".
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
    <>
      <ConditionIssueList issues={step} />
      <Field label="Wait for">
        <div className="abp-seg" role="radiogroup" aria-label="Wait for">
          {MODES.map((m) => (
            <button
              key={m.v}
              type="button"
              role="radio"
              aria-checked={mode === m.v}
              onClick={() => {
                if (mode !== m.v) onMode(m.v);
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
        <ConditionIssueList issues={byField.get("mode")} />
      </Field>

      {untilEvent ? (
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

      <div className="abp-pair">
        <div className="abp-field">
          <label className="abp-label" htmlFor={id}>
            {untilEvent ? "Wait up to" : "How long"}
          </label>
          <input
            id={id}
            type="number"
            min={1}
            className="abp-input"
            value={amount}
            placeholder="2"
            onChange={(e) => onChange(writeWait(e.target.value, unit))}
          />
        </div>
        <div className="abp-field">
          <span className="abp-label" aria-hidden="true">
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
        <p className="abp-error" role="alert">
          {untilEvent
            ? `A wait for an event can last at most ${maxWaitDays(mode)} days.`
            : `A wait can last at most ${maxWaitDays(mode)} days.`}
        </p>
      ) : null}
      <ConditionIssueList issues={byField.get("duration")} />

      {untilEvent && waitFor && !builtIn ? (
        <Field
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
        </Field>
      ) : null}
      {untilEvent && builtIn ? (
        <p className="abp-hint">
          Built-in events carry no properties, so they take no filter.
        </p>
      ) : null}
      <ConditionIssueList issues={byField.get("filter")} />

      {untilEvent ? (
        <>
          <p className="abp-hint">
            <b>Did it:</b> the moment the event arrives, they move on down this
            path.
            {outlets.matched
              ? ""
              : " Nothing is on it yet, so the journey ends for them there."}
          </p>
          <p className="abp-hint">
            <b>Didn&apos;t happen in time:</b> if {length || "the wait"} passes
            without it, they take this path instead.
            {outlets.timeout || !outlets.matched
              ? ""
              : " Nothing is on it yet, so they carry on down Did it."}
          </p>
        </>
      ) : (
        <p className="abp-hint">
          Everyone waits here this long before the next step. The clock starts
          when they reach it.
        </p>
      )}
    </>
  );
}
