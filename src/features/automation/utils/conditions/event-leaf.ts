import type { EventNameCheck } from "./event-name";

/** Which "since" windows an event rule may use; `any` lets the user pick. */
export type ConditionEventSince = "entry" | "any" | "days";

/**
 * Whether the day count shows. `days` always shows it; a stored "entry" is
 * moved to it on the first edit so what is shown is what gets saved.
 */
export function showsDayCount(
  eventSince: ConditionEventSince,
  leafSince: string
): boolean {
  return (
    eventSince === "days" || (eventSince === "any" && leafSince === "days")
  );
}

/** A valid, named event that is not among the events received so far. */
export function isEventNotReceived(
  check: EventNameCheck,
  events: readonly { value: string }[]
): boolean {
  return (
    check.ok &&
    check.name !== "" &&
    !events.some((e) => e.value.toLowerCase() === check.name)
  );
}
