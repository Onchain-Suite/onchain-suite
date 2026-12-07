import type { EventWhere } from "@/automation/contracts";
import {
  type WhereDraft,
  whereToDraft,
  whereToNode,
} from "@/automation/utils/conditions/condition-draft";

/** Rows left completely blank are an unfinished click, not a filter. */
export const draftRowsToWire = (rows: WhereDraft[]): EventWhere[] =>
  rows
    .filter((w) => w.path.trim() !== "" || w.value.trim() !== "")
    .map(whereToNode);

/** The stored list as editable rows, each with its own id. */
export const wireToDraftRows = (value: readonly EventWhere[]): WhereDraft[] =>
  value.map(whereToDraft);

/** A change-detection key for the stored list. */
export const wireKey = (value: readonly EventWhere[]): string =>
  JSON.stringify(value);
