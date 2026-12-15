"use client";

import { useCallback, useState } from "react";

import { bringOverFor } from "../data/recipes/bring-over";
import type { BringOverSpec } from "../types/bring-over";
import {
  defaultPicks,
  readPicks,
  sessionStore,
  writePicks,
} from "../utils/bring-over";

export interface BringOverState {
  spec: BringOverSpec | null;
  /** The current picks: saved in this tab, or the defaults. */
  picks: string[];
  /** Whether anyone chose them (false: the defaults, never touched). */
  chosen: boolean;
  setPicks: (next: string[]) => void;
  /** Forget them, once settings are saved. */
  clear: () => void;
}

/**
 * The "Migrate from <tool>" picks for one connector, kept in the tab's
 * session storage so they survive the full-page trip to an OAuth consent
 * screen and are there when the setup wizard opens on the way back.
 */
export function useBringOver(connector: string): BringOverState {
  const spec = bringOverFor(connector);
  const [saved, setSaved] = useState<string[] | null>(() =>
    spec ? readPicks(sessionStore(), connector, spec) : null
  );

  const setPicks = useCallback(
    (next: string[]) => {
      writePicks(sessionStore(), connector, next);
      setSaved(next);
    },
    [connector]
  );
  const clear = useCallback(() => {
    writePicks(sessionStore(), connector, null);
    setSaved(null);
  }, [connector]);

  return {
    spec,
    picks: saved ?? (spec ? defaultPicks(spec) : []),
    chosen: saved !== null,
    setPicks,
    clear,
  };
}
