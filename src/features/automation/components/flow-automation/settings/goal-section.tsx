"use client";

import {
  PROPERTY_HINT_CLASS,
  PROPERTY_INPUT_CLASS,
  PROPERTY_LABEL_CLASS,
  PropertySelect,
  type PropertySelectOption,
} from "../property-select";
import { FlowToggle } from "./flow-toggle";
import { CONDITION_WARN_CLASS } from "@/features/automation/components/conditions/condition-classes";
import { ConditionEditor } from "@/features/automation/components/conditions/condition-editor";
import { ConditionIssueList } from "@/features/automation/components/conditions/condition-issue-list";
import type { ConditionNode } from "@/features/automation/contracts/conditions";
import type { ConditionCatalog } from "@/features/automation/types/condition-catalog";
import type { GoalIssues } from "@/features/automation/utils/conditions/condition-issues";
import {
  clampWindowDays,
  DEFAULT_GOAL_WINDOW_DAYS,
  type GoalState,
  MAX_GOAL_WINDOW_DAYS,
  readGoal,
  writeGoal,
} from "@/features/automation/utils/conditions/goal-settings";

type GoalType = "" | "event" | "field" | "group";

const goalTypeOf = (goal: GoalState | null): GoalType => {
  if (!goal) return "";
  const c = goal.condition;
  return "all" in c || "any" in c ? "group" : c.kind;
};

const FRESH_CONDITION: Record<"event" | "field", ConditionNode> = {
  event: { kind: "event", event: "", op: "happened", since: "entry" },
  field: { kind: "field", key: "", op: "eq" },
};

/**
 * The journey goal: what counts as "this worked", whether hitting it ends the
 * journey, and the window it counts in. Reads either goal shape and writes
 * only the new one, and only when the user changes something.
 */
export function GoalSection({
  settings,
  onChange,
  catalog,
  issues,
  triggerEventType,
}: {
  settings: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  catalog: ConditionCatalog;
  issues: GoalIssues;
  /** The event that starts the flow; a goal on the same event measures nothing. */
  triggerEventType?: string;
}) {
  const goal = readGoal(settings);
  const type = goalTypeOf(goal);

  const options: PropertySelectOption[] = [
    { value: "", label: "No goal", hint: "Skip conversion tracking" },
    { value: "event", label: "An event happened" },
  ];
  if (catalog.fields !== null || type === "field") {
    options.push({ value: "field", label: "A field condition" });
  }
  if (type === "group") {
    options.push({ value: "group", label: "Several rules" });
  }

  const save = (patch: Partial<Omit<GoalState, "legacy">>) => {
    if (!goal && !patch.condition) return;
    onChange(
      writeGoal(settings, {
        condition: patch.condition ?? (goal as GoalState).condition,
        windowDays:
          patch.windowDays ?? goal?.windowDays ?? DEFAULT_GOAL_WINDOW_DAYS,
        exitOnConversion:
          patch.exitOnConversion ?? goal?.exitOnConversion ?? true,
      })
    );
  };

  const pickType = (next: string) => {
    if (next === type) return;
    if (next === "event" || next === "field") {
      save({ condition: FRESH_CONDITION[next] });
    } else if (next === "") {
      onChange(writeGoal(settings, null));
    }
  };

  const goalEvent =
    goal && "kind" in goal.condition && goal.condition.kind === "event"
      ? goal.condition.event
      : "";

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <label className={PROPERTY_LABEL_CLASS}>Goal</label>
        <PropertySelect
          value={type}
          onChange={pickType}
          className="w-full"
          placeholder="No goal"
          options={options}
        />
        <p className={PROPERTY_HINT_CLASS}>
          What a contact has to do for this journey to have worked. It counts
          once per entry, within the window.
        </p>
      </div>
      {goal ? (
        <>
          {goal.legacy ? (
            <p className={PROPERTY_HINT_CLASS}>
              This goal was set up before goals could end a journey, so it only
              counts conversions. Changing anything here saves it in the new
              format.
            </p>
          ) : null}
          <ConditionEditor
            label="Goal condition"
            value={goal.condition}
            onChange={(condition) =>
              condition
                ? save({ condition })
                : onChange(writeGoal(settings, null))
            }
            catalog={catalog}
            issues={issues.condition}
            eventSince="entry"
            allowNotHappened={false}
          />
          {goalEvent && goalEvent === triggerEventType ? (
            <p className={CONDITION_WARN_CLASS}>
              This is the same event that starts the flow, so every entry
              converts the moment it begins. Pick a different outcome to measure
              anything.
            </p>
          ) : null}
          <FlowToggle
            label="Remove the contact from the journey when they hit the goal"
            checked={goal.exitOnConversion}
            onChange={(exitOnConversion) => save({ exitOnConversion })}
          />
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Counts within</span>
            <input
              type="number"
              min={1}
              max={MAX_GOAL_WINDOW_DAYS}
              aria-label="Goal window in days"
              className={`${PROPERTY_INPUT_CLASS} w-16 py-1.5 text-center`}
              value={goal.windowDays}
              onChange={(e) => {
                if (e.target.value === "") return;
                save({ windowDays: clampWindowDays(e.target.value) });
              }}
            />
            <span>days of entering</span>
          </div>
        </>
      ) : null}
      <ConditionIssueList issues={issues.goal} />
    </div>
  );
}
