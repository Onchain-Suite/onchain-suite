import {
  type StepperStepState,
  USAGE_NEAR_LIMIT_PERCENT,
} from "@/settings/constants/settings-card";

/** Where a stepper step is, given the 0-based index of the active one. */
export function stepperStepState(
  index: number,
  current: number
): StepperStepState {
  if (index < current) return "done";
  return index === current ? "active" : "upcoming";
}

/**
 * Whole percent of a limit used, clamped to 0-100. A missing or non-positive
 * limit reads as 0 (there is no bar to fill), never NaN or Infinity.
 */
export function usagePercent(used: number, limit: number): number {
  if (!(limit > 0)) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

export const isNearUsageLimit = (percent: number): boolean =>
  percent >= USAGE_NEAR_LIMIT_PERCENT;
