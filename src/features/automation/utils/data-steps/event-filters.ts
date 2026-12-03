import type {
  EventWhere,
  EventWhereOp,
} from "@/features/automation/contracts/conditions";
import type { CustomEventTriggerFilter } from "@/features/automation/contracts/data-steps";
import { WHERE_OPS } from "@/features/automation/utils/conditions/field-operators";

/*
 * Event property filters in their two stored spellings. A custom-event
 * trigger saves `{ path, operator, value }` (`filters`); a wait-until-event
 * saves the condition shape `{ path, op, value }` (`filter`). The operators
 * and their meaning are the same, so the panel edits one list and these
 * convert at the edge.
 */

const asWhereOp = (value: unknown): EventWhereOp => {
  const op = typeof value === "string" ? value.trim().toLowerCase() : "";
  return (WHERE_OPS as readonly string[]).includes(op)
    ? (op as EventWhereOp)
    : "eq";
};

/**
 * A stored filter list in either spelling, as `EventWhere`s. The
 * `{ tier: "gold" }` shorthand reads as `eq` filters, as the backend reads
 * it. Anything unreadable is skipped, never thrown on.
 */
export const readWhereList = (raw: unknown): EventWhere[] => {
  if (Array.isArray(raw)) {
    return raw
      .filter(
        (f): f is Record<string, unknown> => typeof f === "object" && f !== null
      )
      .map((f) => {
        const where: EventWhere = {
          path: typeof f.path === "string" ? f.path : "",
          op: asWhereOp(f.op ?? f.operator),
        };
        if (f.value !== undefined && f.value !== null) {
          where.value = f.value as EventWhere["value"];
        }
        return where;
      });
  }
  if (typeof raw === "object" && raw !== null) {
    return Object.entries(raw as Record<string, unknown>).map(
      ([path, value]) => ({
        path,
        op: "eq",
        value: value as EventWhere["value"],
      })
    );
  }
  return [];
};

/** `EventWhere`s as a custom-event trigger's `filters`. */
export const toTriggerFilters = (
  where: readonly EventWhere[]
): CustomEventTriggerFilter[] =>
  where.map((w) =>
    w.value === undefined
      ? { path: w.path, operator: w.op }
      : { path: w.path, operator: w.op, value: w.value }
  );
