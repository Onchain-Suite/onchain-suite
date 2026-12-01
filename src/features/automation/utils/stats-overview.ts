import { isJsonObject } from "@/lib/utils";

import type { AutomationStatsOverview } from "@/features/automation/contracts/stats";

const num = (value: unknown): number => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return 0;
};

/**
 * `GET /automations/:id/stats` (or the older performance/preview fallbacks)
 * into the typed overview. Missing numbers read 0; `medianTimeToGoalMs` stays
 * absent unless the backend sends a real number, so the card for it only
 * appears once the backend serves it.
 */
export const readStatsOverview = (raw: unknown): AutomationStatsOverview => {
  const r = isJsonObject(raw) ? raw : {};
  const entries = num(r.entries);
  const conversions = num(r.conversions);
  const goalConversions = num(r.goalConversions);
  const median = r.medianTimeToGoalMs;
  return {
    entries,
    optInEmailsSent: num(r.optInEmailsSent),
    completed: num(r.completed),
    // COMPLETION is reaching the end of the flow; it is not the conversion
    // rate, and the two used to be shown as one.
    completionRate: num(r.completionRate),
    conversions,
    conversionRate:
      num(r.conversionRate) ||
      (entries > 0 ? Math.round((conversions / entries) * 1000) / 10 : 0),
    revenue: num(r.revenue),
    goalConversions,
    goalConversionRate:
      num(r.goalConversionRate) ||
      (entries > 0 ? Math.round((goalConversions / entries) * 1000) / 10 : 0),
    ...(typeof median === "number" && Number.isFinite(median) && median >= 0
      ? { medianTimeToGoalMs: median }
      : {}),
  };
};

/** "45m", "3h 20m", "2d 4h": a duration someone reads at a glance. */
export const formatDurationMs = (ms: number): string => {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 1) return "<1m";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const rest = minutes % 60;
    return rest ? `${hours}h ${rest}m` : `${hours}h`;
  }
  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours ? `${days}d ${restHours}h` : `${days}d`;
};
