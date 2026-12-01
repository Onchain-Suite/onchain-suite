"use client";

import { isJsonObject } from "@/lib/utils";

import {
  PROPERTY_HINT_CLASS,
  PROPERTY_INPUT_CLASS,
  PROPERTY_LABEL_CLASS,
  PropertySelect,
  type PropertySelectOption,
} from "../property-select";

/**
 * The events a goal can actually convert on.
 *
 * ONLY THESE FOUR SOURCES CALL THE CONVERSION RECORDER, so a goal set to
 * anything else never fires, silently, with the Stats tab reading 0% forever
 * and nothing to say why. This field used to be free text whose placeholder
 * suggested "purchase, swap_completed": neither exists, so a user following
 * the hint got a goal that could never convert.
 *
 * Labels are what the contact DID, not the internal event name, because the
 * person configuring a flow is picking an outcome, not a topic string.
 * `list_joined` is deliberately absent, it arrives as `segment_entered`, and
 * offering both would imply a distinction the runtime does not make.
 */
const GOAL_EVENT_OPTIONS: PropertySelectOption[] = [
  { value: "", label: "No goal", hint: "Skip conversion tracking" },
  {
    value: "onchain_event",
    label: "Did something on-chain",
    hint: "A swap, mint or transfer on a watched contract",
  },
  {
    value: "email_opened",
    label: "Opened an email",
    hint: "Any campaign or automation email",
  },
  {
    value: "email_clicked",
    label: "Clicked an email link",
    hint: "A stronger signal than an open",
  },
  {
    value: "segment_entered",
    label: "Joined a list or segment",
    hint: "Entered any audience list",
  },
  {
    value: "form_submitted",
    label: "Submitted a form",
    hint: "Any capture form",
  },
];

/**
 * The goal as an older backend reads it: one event in a window,
 * `settings.goal = { event, windowDays }`. Shown until the backend reads
 * contact conditions (v2.5), because a goal saved in the new shape is one an
 * older runtime never converts.
 */
export function LegacyGoalSection({
  settings,
  onChange,
  triggerEventType,
}: {
  settings: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  /** The event that starts the flow; a goal on the same event measures nothing. */
  triggerEventType?: string;
}) {
  const goal = isJsonObject(settings.goal)
    ? (settings.goal as Record<string, unknown>)
    : null;
  const goalEvent = goal ? String(goal.event ?? "") : "";
  const goalWindow = goal ? Number(goal.windowDays) || 7 : 7;
  const setGoal = (event: string, windowDays: number) => {
    const e = event.trim();
    if (!e) {
      const next = { ...settings };
      delete next.goal;
      onChange(next);
      return;
    }
    onChange({ ...settings, goal: { event: e, windowDays } });
  };

  return (
    <div>
      <label className={PROPERTY_LABEL_CLASS}>Conversion goal</label>
      <PropertySelect
        value={goalEvent}
        onChange={(e) => setGoal(e, goalWindow)}
        className="mt-2 w-full"
        placeholder="No goal"
        options={GOAL_EVENT_OPTIONS}
      />
      <p className={`${PROPERTY_HINT_CLASS} mt-2`}>
        What a contact has to do for this flow to have worked. It counts once
        per enrolment, and only if they do it within the window.
      </p>
      {goalEvent && goalEvent === triggerEventType ? (
        <p className="mt-2 text-xs leading-5 text-amber-500">
          This is the same event that starts the flow, so every enrolment
          converts the moment it begins. Pick a different outcome to measure
          anything.
        </p>
      ) : null}
      {goalEvent ? (
        <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <span>within</span>
          <input
            type="number"
            min={1}
            className={`${PROPERTY_INPUT_CLASS} w-16 py-1.5 text-center`}
            value={goalWindow}
            onChange={(e) =>
              setGoal(goalEvent, Math.max(1, Number(e.target.value) || 7))
            }
          />
          <span>days of enrolling</span>
        </div>
      ) : null}
    </div>
  );
}
