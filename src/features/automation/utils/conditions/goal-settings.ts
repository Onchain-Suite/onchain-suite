import { isJsonObject } from "@/lib/utils";

import type {
  ConditionNode,
  GoalSettings,
} from "@/features/automation/contracts/conditions";

/*
 * Reading and writing `settings.goal` / `settings.exitRules` on the builder
 * graph. Pure, so the legacy mapping is tested without mounting the panel.
 */

export const DEFAULT_GOAL_WINDOW_DAYS = 30;
export const MAX_GOAL_WINDOW_DAYS = 90;
export const MAX_EXIT_RULES = 10;

/** The goal as the panel shows it. */
export interface GoalState {
  condition: ConditionNode;
  windowDays: number;
  exitOnConversion: boolean;
  /**
   * Read from the legacy `{ event, windowDays }` shape. It is displayed as an
   * event condition but left untouched in settings until the user edits it,
   * because re-saving it changes behaviour: the legacy shape never removes a
   * contact on conversion.
   */
  legacy: boolean;
}

/** 1-90 whole days; anything unreadable is the backend default. */
export const clampWindowDays = (value: unknown): number => {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_GOAL_WINDOW_DAYS;
  return Math.min(MAX_GOAL_WINDOW_DAYS, Math.max(1, Math.round(n)));
};

/**
 * A structural check, not validation: enough to know the editor can render
 * it. The backend validates the contents and reports problems by path.
 */
export const isConditionNode = (value: unknown): value is ConditionNode => {
  if (!isJsonObject(value)) return false;
  if (Array.isArray(value.all) || Array.isArray(value.any)) return true;
  return value.kind === "event" || value.kind === "field";
};

export const readGoal = (
  settings: Record<string, unknown>
): GoalState | null => {
  const { goal } = settings;
  if (!isJsonObject(goal)) return null;

  if (goal.condition !== undefined) {
    if (!isConditionNode(goal.condition)) return null;
    return {
      condition: goal.condition,
      windowDays: clampWindowDays(goal.windowDays),
      // Omitted means true for the condition shape.
      exitOnConversion: goal.exitOnConversion !== false,
      legacy: false,
    };
  }

  const event = typeof goal.event === "string" ? goal.event.trim() : "";
  if (!event) return null;
  return {
    condition: { kind: "event", event, op: "happened", since: "entry" },
    windowDays: clampWindowDays(goal.windowDays),
    // The legacy shape only exits when it says so explicitly.
    exitOnConversion: goal.exitOnConversion === true,
    legacy: true,
  };
};

/** The new-shape goal for settings. Always written whole, never merged. */
export const goalToSettings = (
  goal: Omit<GoalState, "legacy">
): GoalSettings => ({
  condition: goal.condition,
  windowDays: clampWindowDays(goal.windowDays),
  exitOnConversion: goal.exitOnConversion,
});

export const writeGoal = (
  settings: Record<string, unknown>,
  goal: Omit<GoalState, "legacy"> | null
): Record<string, unknown> => {
  const next = { ...settings };
  if (goal) next.goal = goalToSettings(goal);
  else delete next.goal;
  return next;
};

export const readExitRules = (
  settings: Record<string, unknown>
): ConditionNode[] =>
  Array.isArray(settings.exitRules)
    ? settings.exitRules.filter(isConditionNode)
    : [];

export const writeExitRules = (
  settings: Record<string, unknown>,
  rules: ConditionNode[]
): Record<string, unknown> => {
  const next = { ...settings };
  if (rules.length > 0) next.exitRules = rules.slice(0, MAX_EXIT_RULES);
  else delete next.exitRules;
  return next;
};
