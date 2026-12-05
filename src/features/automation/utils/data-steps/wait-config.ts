import type { WaitMode } from "@/automation/contracts";
import { readWhereList } from "@/automation/utils/data-steps/event-filters";
import { type FlowEdgeLike, isTimeoutEdge } from "@/automation/utils/flow-tree";
import {
  parseDurationToSeconds,
  readWait,
  type WaitUnit,
} from "@/automation/utils/wait-duration";

/*
 * A wait's mode, its ceiling and its "wait for" event, as the panel edits
 * them. The duration itself is still `wait-duration.ts` (`seconds` plus a
 * readable `duration`): one duration format for both modes, so switching
 * mode never loses the number typed.
 */

const DAY_SECONDS = 86_400;

/** The backend's ceilings (`WAIT_DURATION_TOO_LONG`). */
export const MAX_TIMED_WAIT_DAYS = 365;
export const MAX_UNTIL_EVENT_WAIT_DAYS = 90;

/** Built-in events a wait can be woken by (`BUILT_IN_WAIT_EVENTS`). They
 *  carry no properties to the wait, so they take no filter. */
export const BUILT_IN_WAIT_EVENTS: readonly { value: string; label: string }[] =
  [
    { value: "segment_entered", label: "Joined a segment" },
    { value: "list_joined", label: "Joined a list" },
    { value: "form_submitted", label: "Submitted a form" },
    { value: "email_opened", label: "Opened an email" },
    { value: "email_clicked", label: "Clicked an email link" },
    { value: "onchain_event", label: "Did something on-chain" },
  ];

const BUILT_IN_NAMES = new Set(BUILT_IN_WAIT_EVENTS.map((e) => e.value));

/** Names compare case-insensitively, as the backend does. */
export const isBuiltInWaitEvent = (name: string): boolean =>
  BUILT_IN_NAMES.has(name.trim().toLowerCase());

export const readWaitMode = (data: { mode?: unknown }): WaitMode =>
  data.mode === "until_event" ? "until_event" : "duration";

export const maxWaitDays = (mode: WaitMode): number =>
  mode === "until_event" ? MAX_UNTIL_EVENT_WAIT_DAYS : MAX_TIMED_WAIT_DAYS;

const UNIT_SECONDS: Record<string, number> = {
  seconds: 1,
  minutes: 60,
  hours: 3600,
  days: DAY_SECONDS,
};

const positive = (v: unknown): number => {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? n : 0;
};

/**
 * The stored length in seconds, 0 when none is set. Reads every form the
 * backend accepts (a unit key, `delayMs`, `amount` + `unit`) so a wait saved
 * by the API or an older builder is not reported as missing its duration.
 */
export const waitSeconds = (data: Record<string, unknown>): number => {
  for (const [key, mult] of Object.entries(UNIT_SECONDS)) {
    const n = positive(data[key]);
    if (n > 0) return n * mult;
  }
  const ms = positive(data.delayMs);
  if (ms > 0) return ms / 1000;
  const amount = positive(data.amount);
  const unit = typeof data.unit === "string" ? data.unit : "minutes";
  if (amount > 0 && UNIT_SECONDS[unit]) return amount * UNIT_SECONDS[unit];
  return parseDurationToSeconds(data.duration);
};

/** True when the wait is longer than its mode allows. */
export const waitTooLong = (data: Record<string, unknown>): boolean =>
  waitSeconds(data) > maxWaitDays(readWaitMode(data)) * DAY_SECONDS;

/**
 * What switching mode saves on the node. Back to a timed wait drops the event
 * and its filter, so a wait never carries a `waitFor` it does not act on.
 */
export const writeWaitMode = (mode: WaitMode): Record<string, unknown> =>
  mode === "until_event"
    ? { mode }
    : { mode: undefined, waitFor: undefined, filter: undefined };

/** One line for the node: "Until passport completed, up to 2 days". */
export const waitUntilEventSummary = (
  waitFor: string,
  length: string
): string => {
  const name = waitFor.trim().replace(/_/g, " ");
  if (!name) return "";
  return length ? `Until ${name}, up to ${length}` : `Until ${name}`;
};

export interface WaitSetupIssue {
  code: string;
  message: string;
}

/** What a wait still needs before it can publish, in the backend's codes. */
export const waitSetupIssue = (
  data: Record<string, unknown>
): WaitSetupIssue | null => {
  const mode = readWaitMode(data);
  // A wall-clock wait ("until 09:00") has no length to check.
  const wallClock = typeof data.until === "string" && data.until.trim() !== "";
  if (!wallClock && waitSeconds(data) <= 0) {
    return { code: "INVALID_WAIT_CONFIG", message: "Needs a duration" };
  }
  if (!wallClock && waitTooLong(data)) {
    return {
      code: "WAIT_DURATION_TOO_LONG",
      message: `Waits longer than ${maxWaitDays(mode)} days`,
    };
  }
  if (mode === "until_event") {
    const name = typeof data.waitFor === "string" ? data.waitFor.trim() : "";
    if (!name) {
      return {
        code: "WAIT_EVENT_MISSING",
        message: "Needs an event to wait for",
      };
    }
    if (isBuiltInWaitEvent(name) && readWhereList(data.filter).length > 0) {
      return {
        code: "WAIT_FILTER_UNSUPPORTED",
        message: "Filters only work on your own app events",
      };
    }
  }
  return null;
};

/** Units a wait-until-event offers: the brief's minutes, hours and days. */
export const UNTIL_EVENT_UNITS: WaitUnit[] = ["minutes", "hours", "days"];

export interface ReadWaitForModeParams {
  duration?: unknown;
  seconds?: unknown;
}

export interface ReadWaitForModeResult {
  amount: string;
  unit: WaitUnit;
}

/**
 * The amount and unit to show for a mode. A timed wait of "2 weeks" reads as
 * 14 days once it waits for an event, whose picker has no weeks.
 */
export const readWaitForMode = (
  data: ReadWaitForModeParams,
  mode: WaitMode
): ReadWaitForModeResult => {
  const read = readWait(data);
  if (mode !== "until_event" || read.unit !== "weeks") return read;
  return { amount: String(Number(read.amount) * 7), unit: "days" };
};

export interface WaitOutletsResult {
  matched: boolean;
  timeout: boolean;
}

/** Which of a wait-until-event's two paths have an edge out of it. */
export const waitOutlets = (
  edges: readonly FlowEdgeLike[],
  id: string | null
): WaitOutletsResult => {
  const out = id ? edges.filter((e) => e.source === id) : [];
  return {
    matched: out.some((e) => !isTimeoutEdge(e)),
    timeout: out.some(isTimeoutEdge),
  };
};

/** Config keys the backend can name in a wait issue's path. */
const DURATION_KEYS = new Set([
  "seconds",
  "minutes",
  "hours",
  "days",
  "milliseconds",
  "delayMs",
  "durationMs",
  "amount",
  "value",
  "unit",
  "until",
  "timezone",
  "duration",
  "delaySeconds",
]);

/**
 * The panel field a wait issue belongs on: from the config key in its path
 * (`data.waitFor`), else from its code (`WAIT_EVENT_MISSING`). "duration" is
 * the How long / Wait up to row, whatever unit key the backend named.
 */
export const waitIssueField = (key: string, code: string): string | null => {
  if (key) {
    if (DURATION_KEYS.has(key)) return "duration";
    if (key === "waitFor" || key === "eventType") return "waitFor";
    if (key === "filter") return "filter";
    if (key === "mode") return "mode";
    return null;
  }
  if (code === "WAIT_EVENT_MISSING") return "waitFor";
  if (code.startsWith("WAIT_FILTER")) return "filter";
  if (code === "WAIT_MODE_UNKNOWN") return "mode";
  if (code.startsWith("WAIT_DURATION") || code === "INVALID_WAIT_CONFIG") {
    return "duration";
  }
  return null;
};
