import { useQuery } from "@tanstack/react-query";
import { useCallback, useRef } from "react";

import {
  type IntelligenceEnrichmentStatus,
  intelligenceService,
} from "../intelligence.service";
import { walletsAwaitingEnrichment } from "../utils/enrichment-status-text";

interface EnrichmentPollState {
  seen: boolean;
  awaiting: number | null;
  changedAt: number;
}

const POLL_MS = 5_000;
/** Stop polling once the awaiting count has not moved for this long. */
const STALL_MS = 60_000;

/**
 * This workspace's enrichment status, polled only while its OWN work moves.
 *
 * The header used to poll on the shared queue's `pending` (every workspace's
 * jobs), so it spun and said "N jobs running" for work that was not ours. It
 * now watches this workspace's wallets awaiting enrichment (tracked minus
 * enriched) and polls while that number is changing, or for a minute after a
 * refresh starts. A count stuck above zero (wallets the provider cannot
 * price) stops the poll instead of spinning forever.
 */
export function useEnrichmentStatus() {
  // `changedAt` 0 = not moving. The first reading is a baseline, not a
  // change, so opening the page does not start a poll on its own.
  const last = useRef<EnrichmentPollState>({
    seen: false,
    awaiting: null,
    changedAt: 0,
  });

  const query = useQuery({
    queryKey: ["intelligence", "enrichment", "status"],
    queryFn: () => intelligenceService.getEnrichmentStatus(),
    retry: false,
    refetchOnWindowFocus: false,
    refetchInterval: (q) => {
      const awaiting = walletsAwaitingEnrichment(
        q.state.data as IntelligenceEnrichmentStatus | undefined
      );
      const now = Date.now();
      if (!last.current.seen) {
        last.current = { ...last.current, seen: true, awaiting };
      } else if (awaiting !== last.current.awaiting) {
        last.current = { seen: true, awaiting, changedAt: now };
      }
      // Poll while the count is moving (or a refresh just started, which
      // can add wallets before any are enriched); stop once it settles.
      return now - last.current.changedAt < STALL_MS ? POLL_MS : false;
    },
  });

  /** Call when a refresh starts: poll again even if the count had stalled. */
  const watch = useCallback(() => {
    last.current = { ...last.current, changedAt: Date.now() };
    query.refetch().catch(() => undefined);
  }, [query]);

  const awaiting = walletsAwaitingEnrichment(query.data);
  const progressing =
    awaiting !== null &&
    awaiting > 0 &&
    Date.now() - last.current.changedAt < STALL_MS;

  return { status: query.data, awaiting, progressing, watch };
}
