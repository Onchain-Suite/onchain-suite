import { useCallback, useRef, useState } from "react";

import {
  type IntelligenceQuerySuggestionTrackRequest,
  intelligenceService,
} from "@/features/intelligence/intelligence.service";

export interface SuggestionAttribution {
  /** The suggestion loaded in the editor now, if any. */
  activeSuggestionId: string | null;
  /** Loading a suggestion into the editor makes it active. */
  setActiveSuggestionId: (id: string | null) => void;
  /** Records that the active suggestion produced this stored result and counts the run. */
  recordRun: (queryId: string) => void;
  /** Credits the suggestion behind `queryId`; skipped when unknown. */
  trackForResult: (
    queryId: string | null,
    payload: IntelligenceQuerySuggestionTrackRequest
  ) => Promise<void>;
}

async function track(
  suggestionId: string | undefined,
  payload: IntelligenceQuerySuggestionTrackRequest
) {
  if (!suggestionId) return;
  try {
    await intelligenceService.trackQuerySuggestion(suggestionId, payload);
  } catch {
    // Analytics should never block the main query flow.
  }
}

/**
 * Which suggestion produced which stored result. A conversion is credited to
 * the suggestion behind the result it acts on (a chat message's actions
 * retarget the current queryId), so converting an older or unrelated result
 * never counts toward the suggestion loaded in the editor now.
 */
export function useSuggestionAttribution(): SuggestionAttribution {
  const [activeSuggestionId, setActiveSuggestionId] = useState<string | null>(
    null
  );
  const byQueryIdRef = useRef(new Map<string, string>());
  const activeRef = useRef(activeSuggestionId);
  activeRef.current = activeSuggestionId;

  const recordRun = useCallback((queryId: string) => {
    const active = activeRef.current;
    if (active) byQueryIdRef.current.set(queryId, active);
    // Fire and forget: analytics never blocks the run.
    track(active ?? undefined, {
      executed: true,
      metadata: { source: "sql-run" },
    });
  }, []);

  const trackForResult = useCallback(
    (
      queryId: string | null,
      payload: IntelligenceQuerySuggestionTrackRequest
    ) => {
      return track(
        queryId ? byQueryIdRef.current.get(queryId) : undefined,
        payload
      );
    },
    []
  );

  return {
    activeSuggestionId,
    setActiveSuggestionId,
    recordRun,
    trackForResult,
  };
}
