/**
 * A wait's length as the panel edits it: a number and a unit, side by side,
 * stored the way the runtime reads it (`duration` prose plus `seconds`).
 */

export type WaitUnit = "minutes" | "hours" | "days" | "weeks";

export const WAIT_UNITS: WaitUnit[] = ["minutes", "hours", "days", "weeks"];

const UNIT_SECONDS: Record<WaitUnit, number> = {
  minutes: 60,
  hours: 3600,
  days: 86400,
  weeks: 604800,
};

export interface ReadWaitParams {
  duration?: unknown;
  seconds?: unknown;
}

export interface ReadWaitResult {
  amount: string;
  unit: WaitUnit;
}

/** The amount and unit a stored wait reads as; days when nothing is set. */
export function readWait(data: ReadWaitParams): ReadWaitResult {
  const seconds =
    typeof data.seconds === "number" && data.seconds > 0
      ? data.seconds
      : parseDurationToSeconds(data.duration);
  if (seconds <= 0) return { amount: "", unit: "days" };
  // The largest unit that divides it evenly, so "2 days" reads as 2 days.
  for (const unit of [...WAIT_UNITS].reverse()) {
    if (seconds % UNIT_SECONDS[unit] === 0) {
      return { amount: String(seconds / UNIT_SECONDS[unit]), unit };
    }
  }
  return {
    amount: String(Math.max(1, Math.round(seconds / 60))),
    unit: "minutes",
  };
}

// A type alias, not an interface: callers pass it where Record<string, unknown> is expected.
export type WriteWaitResult = { duration: string; seconds: number };

/** What a wait stores for an amount and unit; an empty amount clears it. */
export function writeWait(amount: string, unit: WaitUnit): WriteWaitResult {
  const n = Number(amount);
  if (!amount.trim() || !Number.isFinite(n) || n <= 0) {
    return { duration: "", seconds: 0 };
  }
  const label = n === 1 ? unit.slice(0, -1) : unit;
  return {
    duration: `${n} ${label}`,
    seconds: Math.round(n * UNIT_SECONDS[unit]),
  };
}

/**
 * "2 days" / "45m" / "1 hour" → seconds. The wait step stores prose, the
 * runtime needs a positive number (`INVALID_WAIT_CONFIG`), so the builder
 * converts rather than letting publish fail on it. Returns 0 when unparseable.
 */
export const parseDurationToSeconds = (input: unknown): number => {
  if (typeof input === "number")
    return Number.isFinite(input) && input > 0 ? Math.round(input) : 0;
  const text = (typeof input === "string" ? input.trim() : "").toLowerCase();
  if (text.length === 0) return 0;
  const units: [RegExp, number][] = [
    [/(\d+(?:\.\d+)?)\s*(?:w|week|weeks)\b/, 604800],
    [/(\d+(?:\.\d+)?)\s*(?:d|day|days)\b/, 86400],
    [/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/, 3600],
    [/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b/, 60],
    [/(\d+(?:\.\d+)?)\s*(?:s|sec|secs|second|seconds)\b/, 1],
  ];
  let total = 0;
  for (const [pattern, multiplier] of units) {
    const match = text.match(pattern);
    if (match) total += Number(match[1]) * multiplier;
  }
  if (total > 0) return Math.round(total);
  // A bare number is read as minutes, matching the placeholder copy.
  const bare = text.match(/^(\d+(?:\.\d+)?)$/);
  return bare ? Math.round(Number(bare[1]) * 60) : 0;
};
