"use client";

import { useState } from "react";

import type { EventWhere } from "@/automation/contracts";
import type { WhereDraft } from "@/automation/utils/conditions/condition-draft";
import {
  draftRowsToWire,
  wireKey,
  wireToDraftRows,
} from "@/automation/utils/event-filter";

interface EventFilterRowsState {
  rows: WhereDraft[];
  /** The key of the wire list these rows were last in step with. */
  key: string;
}

export interface EventFilterRows {
  rows: WhereDraft[];
  commit: (next: WhereDraft[]) => void;
}

/**
 * Rows keep their own ids and half-typed values here, so the node stores only
 * what the backend reads. When the stored list changes underneath (not from
 * this hook's own commit), the rows are rebuilt from it during render.
 */
export function useEventFilterRows(
  value: readonly EventWhere[],
  onChange: (next: EventWhere[]) => void
): EventFilterRows {
  const valueKey = wireKey(value);
  const [state, setState] = useState<EventFilterRowsState>(() => ({
    rows: wireToDraftRows(value),
    key: valueKey,
  }));
  let { rows } = state;
  if (state.key !== valueKey) {
    rows = wireToDraftRows(value);
    setState({ rows, key: valueKey });
  }

  const commit = (next: WhereDraft[]) => {
    const wire = draftRowsToWire(next);
    setState({ rows: next, key: wireKey(wire) });
    onChange(wire);
  };
  return { rows, commit };
}
