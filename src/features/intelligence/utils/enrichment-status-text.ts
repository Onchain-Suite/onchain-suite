import { formatCount } from "@/utils/number-format";

import type { IntelligenceEnrichmentStatus } from "../intelligence.service";

/** "12m ago" style age of an ISO time, or null when there is no valid time. */
export const timeAgo = (
  iso: string | null | undefined,
  now: number = Date.now()
): string | null => {
  if (!iso) return null;
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return null;
  const secs = Math.max(0, Math.round((now - then) / 1000));
  if (secs < 60) return "just now";
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
};

/**
 * This workspace's wallets that have a metrics row but were never enriched
 * (tracked minus enriched). Null when the API does not say how many are
 * tracked: unknown, not zero.
 */
export function walletsAwaitingEnrichment(
  status: IntelligenceEnrichmentStatus | undefined
): number | null {
  if (!status || typeof status.trackedWallets !== "number") return null;
  return Math.max(0, status.trackedWallets - status.enrichedWallets);
}

export interface EnrichmentStatusTextResult {
  line: string;
  detail: string;
}

/**
 * The Intelligence header's status line and its tooltip.
 *
 * A workspace that has never been enriched used to read "Data enriched just
 * now · 0 wallets": a missing timestamp fell through to "just now". It now
 * says it has not been enriched. The tooltip carries the detail the API
 * already returns: enriched vs tracked wallets, the exact time, and how many
 * of THIS workspace's wallets are still awaiting enrichment. The shared
 * queue's job count (every workspace) is never shown: it is not ours.
 */
export function enrichmentStatusText(
  status: IntelligenceEnrichmentStatus | undefined,
  now: number = Date.now()
): EnrichmentStatusTextResult {
  if (!status) return { line: "Checking enrichment…", detail: "" };
  const enriched = formatCount(status.enrichedWallets);
  const age = timeAgo(status.lastEnrichedAt, now);
  const line = age
    ? `Data enriched ${age} · ${enriched} wallet${status.enrichedWallets === 1 ? "" : "s"}`
    : "Not enriched yet";
  const parts: string[] = [];
  if (status.lastEnrichedAt && age) {
    parts.push(
      `Last enrichment: ${new Date(status.lastEnrichedAt).toLocaleString()}`
    );
  }
  if (typeof status.trackedWallets === "number") {
    parts.push(
      `${enriched} of ${formatCount(status.trackedWallets)} tracked wallets enriched`
    );
  }
  const awaiting = walletsAwaitingEnrichment(status);
  if (awaiting !== null && awaiting > 0) {
    parts.push(
      `${formatCount(awaiting)} wallet${awaiting === 1 ? "" : "s"} awaiting enrichment`
    );
  }
  return { line, detail: parts.join("\n") };
}
