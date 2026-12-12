import { isJsonObject } from "@/lib/utils";

import type {
  AutomationGoalReport,
  AutomationStatsOverview,
  ConditionNode,
} from "@/automation/contracts";
import { asNullableNumber } from "@/automation/utils/coerce";
import { readEmailKinds } from "@/automation/utils/email-kinds";
import { readSplitReports } from "@/automation/utils/split-report";

const num = (value: unknown): number => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return 0;
};

const finiteMs = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;

interface ReadGoalReportParams {
  entries: number;
  reached: number;
  rate: number;
}

/**
 * The v2.5 `goal` block. Absent (an older backend) stays absent, so the card
 * can tell "no median yet" (null) from "this backend has no median".
 */
const readGoalReport = (
  raw: unknown,
  fallback: ReadGoalReportParams
): AutomationGoalReport | undefined => {
  if (!isJsonObject(raw)) return undefined;
  return {
    entered: "entered" in raw ? num(raw.entered) : fallback.entries,
    reached: "reached" in raw ? num(raw.reached) : fallback.reached,
    conversionRate:
      "conversionRate" in raw ? num(raw.conversionRate) : fallback.rate,
    medianTimeToGoalMs: finiteMs(raw.medianTimeToGoalMs),
    timedConversions: num(raw.timedConversions),
    denominator: "entries",
  };
};

/**
 * `GET /automations/:id/stats` (or the older performance/preview fallbacks)
 * into the typed overview. Missing counts read 0; a missing entries total or
 * rate is null (unknown), never 0. A top-level
 * `medianTimeToGoalMs` stays absent unless it is a real number; the v2.5
 * `goal` block carries the median (null when nothing is timed yet).
 */
export const readStatsOverview = (raw: unknown): AutomationStatsOverview => {
  const r = isJsonObject(raw) ? raw : {};
  const entries = asNullableNumber(r.entries);
  const conversions = num(r.conversions);
  const goalConversions = num(r.goalConversions);
  const median = r.medianTimeToGoalMs;
  // A rate the backend omitted is derived from counts when they are real,
  // else unknown (null). A real 0 is kept as 0.
  const rateOf = (sent: unknown, count: number): number | null =>
    asNullableNumber(sent) ??
    (entries !== null && entries > 0
      ? Math.round((count / entries) * 1000) / 10
      : null);
  const goalConversionRate = rateOf(r.goalConversionRate, goalConversions);
  const goal = readGoalReport(r.goal, {
    entries: entries ?? 0,
    reached: goalConversions,
    rate: goalConversionRate ?? 0,
  });
  return {
    entries,
    optInEmailsSent: num(r.optInEmailsSent),
    completed: num(r.completed),
    // COMPLETION is reaching the end of the flow; it is not the conversion
    // rate, and the two used to be shown as one.
    completionRate: asNullableNumber(r.completionRate),
    exitedAtGoal: num(r.exitedAtGoal),
    exitedByRule: num(r.exitedByRule),
    conversions,
    conversionRate: rateOf(r.conversionRate, conversions),
    revenue: asNullableNumber(r.revenue),
    goalConversions,
    goalConversionRate,
    ...(typeof median === "number" && Number.isFinite(median) && median >= 0
      ? { medianTimeToGoalMs: median }
      : {}),
    ...(goal ? { goal } : {}),
    splits: readSplitReports(r.splits),
    emailKinds: readEmailKinds(r.emailKinds),
  };
};

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

/**
 * "1 day 4 hours", "3 hours 20 minutes", "45 minutes": the two largest
 * units, written out, for a sentence rather than a dense table cell.
 */
export const formatDurationLong = (ms: number): string => {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 1) return "Less than a minute";
  if (minutes < 60) return plural(minutes, "minute");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const rest = minutes % 60;
    return rest
      ? `${plural(hours, "hour")} ${plural(rest, "minute")}`
      : plural(hours, "hour");
  }
  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours
    ? `${plural(days, "day")} ${plural(restHours, "hour")}`
    : plural(days, "day");
};

/** "Median time to goal" as the card says it, or null to leave it out. */
export const medianTimeToGoalText = (
  overview: AutomationStatsOverview
): string | null => {
  const ms = overview.goal
    ? overview.goal.medianTimeToGoalMs
    : overview.medianTimeToGoalMs;
  // An older backend serves no median at all: say nothing rather than guess.
  if (ms === undefined) return null;
  return ms === null ? "Not enough data" : formatDurationLong(ms);
};

const humanize = (name: string) => name.replace(/[_.:-]+/g, " ").trim();

/**
 * A short name for a goal that is one event happening, e.g.
 * `passport_completed` reads "passport completed". A field comparison or a
 * group has no honest short name, and the card says "Goal reached".
 */
export const goalName = (condition: ConditionNode): string | null =>
  "kind" in condition &&
  condition.kind === "event" &&
  condition.op === "happened"
    ? humanize(condition.event) || null
    : null;

/**
 * The detail lines under "Completed". A goal exit or an exit-rule exit ends
 * the journey early, so it is not a completion; those entries are shown
 * beside it instead of disappearing from the card.
 */
export const completionDetails = (
  o: Pick<
    AutomationStatsOverview,
    "completed" | "exitedAtGoal" | "exitedByRule"
  >
): string[] => {
  const lines = [`${o.completed.toLocaleString()} reached the last step`];
  if (o.exitedAtGoal > 0) {
    lines.push(`${o.exitedAtGoal.toLocaleString()} left early at the goal`);
  }
  if (o.exitedByRule > 0) {
    lines.push(`${o.exitedByRule.toLocaleString()} left by an exit rule`);
  }
  return lines;
};
