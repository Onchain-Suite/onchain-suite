import { isJsonObject } from "@/lib/utils";

import type {
  AudienceProfile,
  AudienceProfileDappStats,
  AudienceProfileEmailEvent,
  AudienceProfileTransaction,
} from "@/audience/audience.service";

/** Null = unknown (no server rate and no emails to compute one from). */
export interface ProfileEmailStats {
  openRate: number | null;
  clickRate: number | null;
}

/** Null = unknown: no source carried the figure. Never read unknown as 0. */
export interface ProfileOnchainSummary {
  totalTxns: number | null;
  totalVolumeUsd: number | null;
}

export type TransactionDirection = "in" | "out" | null;

const pickStrings = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((s): s is string => typeof s === "string")
    : [];

/** Segments from the profile root, falling back to `attributes`. */
export function deriveIntelligenceSegments(
  profile: AudienceProfile | undefined
): string[] {
  const fromDirect = pickStrings(profile?.intelligenceSegments);
  if (fromDirect.length > 0) return fromDirect;
  const attrs = profile?.attributes;
  return isJsonObject(attrs) ? pickStrings(attrs.intelligenceSegments) : [];
}

export function deriveProfileAttributes(
  profile: AudienceProfile | undefined
): Array<[string, unknown]> {
  const attrs = profile?.attributes;
  return isJsonObject(attrs) ? Object.entries(attrs) : [];
}

const rate = (count: number, total: number): number | null =>
  total > 0 ? Math.round((count / total) * 1000) / 10 : null;

/** Server-provided rates when present, else computed from the loaded emails. */
export function deriveEmailStats(
  profile: AudienceProfile | undefined,
  emails: AudienceProfileEmailEvent[] | undefined
): ProfileEmailStats {
  const direct = profile?.emailStats;
  if (
    isJsonObject(direct) &&
    typeof direct.openRate === "number" &&
    typeof direct.clickRate === "number"
  ) {
    return { openRate: direct.openRate, clickRate: direct.clickRate };
  }
  const items = emails ?? [];
  const opened = items.filter(
    (e) => !!e.openedAt || String(e.status).includes("open")
  ).length;
  const clicked = items.filter(
    (e) => !!e.clickedAt || String(e.status).includes("click")
  ).length;
  return {
    openRate: rate(opened, items.length),
    clickRate: rate(clicked, items.length),
  };
}

/**
 * Prefer the derived dapp-stats endpoint (true totals), then any summary
 * embedded on the profile, then the loaded transactions page.
 */
export function deriveOnchainSummary(
  profile: AudienceProfile | undefined,
  dappStats: AudienceProfileDappStats | undefined,
  transactions: AudienceProfileTransaction[] | undefined
): ProfileOnchainSummary {
  if (
    dappStats &&
    typeof dappStats.transactions_count === "number" &&
    typeof dappStats.total_volume_usd === "number"
  ) {
    return {
      totalTxns: dappStats.transactions_count,
      totalVolumeUsd: dappStats.total_volume_usd,
    };
  }
  const direct = profile?.onchainSummary;
  const obj = isJsonObject(direct) ? direct : null;
  const totalTxns =
    obj && typeof obj.totalTxns === "number"
      ? obj.totalTxns
      : (transactions?.length ?? null);
  const priced = (transactions ?? []).filter(
    (t): t is AudienceProfileTransaction & { valueUsd: number } =>
      typeof t.valueUsd === "number"
  );
  const totalVolumeUsd =
    obj && typeof obj.totalVolumeUsd === "number"
      ? obj.totalVolumeUsd
      : priced.length > 0
        ? priced.reduce((sum, t) => sum + t.valueUsd, 0)
        : null;
  return { totalTxns, totalVolumeUsd };
}

/** Whether the transaction left ("out") or reached ("in") the wallet. */
export function transactionDirection(
  tx: Pick<AudienceProfileTransaction, "from" | "to">,
  walletFull: string
): TransactionDirection {
  const wallet = walletFull.toLowerCase();
  if (wallet.length === 0) return null;
  if (typeof tx.from === "string" && tx.from.toLowerCase() === wallet)
    return "out";
  if (typeof tx.to === "string" && tx.to.toLowerCase() === wallet) return "in";
  return null;
}

/** Joined `value asset` text, or "-" when neither part is a non-empty string. */
export function formatTransactionAmount(
  tx: Pick<AudienceProfileTransaction, "value" | "asset">
): string {
  return (
    [tx.value, tx.asset]
      .filter((part) => typeof part === "string" && part.length > 0)
      .join(" ") || "-"
  );
}
