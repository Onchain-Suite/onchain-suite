"use client";

import { ConditionEditor } from "@/features/automation/components/conditions/condition-editor";
import { ConditionIssueList } from "@/features/automation/components/conditions/condition-issue-list";
import type { PropertySelectOption } from "@/features/automation/components/flow-automation/property-select";
import { Toggle } from "@/features/automation/components/flow-automation/step-panel/panel-ui";
import { PickField } from "@/features/automation/components/flow-automation/step-panel/pick-field";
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
  if (type === "group")
    options.push({ value: "group", label: "Several rules" });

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
    <>
      <PickField
        label="Goal"
        optional
        value={type}
        onChange={pickType}
        options={options}
        placeholder="No goal"
        hint="What a contact has to do for this journey to have worked. It counts once per entry, within the window."
      />
      {goal ? (
        <>
          {goal.legacy ? (
            <p className="abp-hint">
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
            <p className="abp-warn">
              This is the same event that starts the flow, so every entry
              converts the moment it begins. Pick a different outcome to measure
              anything.
            </p>
          ) : null}
          <Toggle
            label="Remove the contact from the journey when they hit the goal"
            checked={goal.exitOnConversion}
            onChange={(exitOnConversion) => save({ exitOnConversion })}
          />
          <div className="cde-inline">
            <span>Counts within</span>
            <input
              type="number"
              min={1}
              max={MAX_GOAL_WINDOW_DAYS}
              aria-label="Goal window in days"
              className="abp-input cde-days"
              value={goal.windowDays}
              onChange={(e) => {
                if (e.target.value === "") return;
                save({ windowDays: clampWindowDays(e.target.value) });
              }}
            />
            <span>days of entering</span>
          </div>
          <ConditionIssueList issues={issues.goal} />
        </>
      ) : (
        <ConditionIssueList issues={issues.goal} />
      )}
    </>
  );
}
