import type { WaitMode } from "@/automation/contracts";
import { type FlowEdgeLike, isTimeoutEdge } from "@/automation/utils/flow-tree";
import { readWait, type WaitUnit } from "@/automation/utils/wait-duration";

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
