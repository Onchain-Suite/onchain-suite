import type {
  PaygLedgerEntry,
  PaygMeterSpend,
  PaygWallet,
} from "@/billing/contracts";
import {
  LOW_BALANCE_USD,
  METER_LABELS,
  RECENT_LEDGER_LIMIT,
  TOP_UP_MAX_USD,
  TOP_UP_MIN_USD,
} from "@/settings/constants/payg-wallet";

/**
 * Ledger amounts can be sub-cent (a single AI-credit debit), so this shows more
 * precision than the whole-dollar balance.
 */
export const formatLedgerUsd = (value: number): string =>
  value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });

/** The cost category of a meter key, or the key itself when it is not known. */
export const meterLabel = (meter: string): string =>
  METER_LABELS[meter] ?? meter;

export interface DescribeLedgerEntryParams {
  kind?: string;
  meter?: string | null;
  quantity?: number | null;
}

/**
 * A one-line description for a usage-wallet ledger entry from its kind + meter
 * (+ quantity), so the breakdown reads "AI credits · 1,200" / "Top up" rather
 * than a raw meter key.
 */
export function describeLedgerEntry(entry: DescribeLedgerEntryParams): string {
  if (entry.kind === "topup") return "Top up";
  if (entry.kind === "grant") return "Credit grant";
  if (entry.kind === "adjustment") return "Adjustment";
  const meter = entry.meter ?? "";
  const base = METER_LABELS[meter] ?? (meter || "Usage");
  const qty =
    typeof entry.quantity === "number" && entry.quantity > 0
      ? ` · ${entry.quantity.toLocaleString()}`
      : "";
  return `${base}${qty}`;
}

/** The plan name that means pay-as-you-go (compared as the catalog slug). */
export const isPaygPlanName = (planName: string): boolean =>
  planName.trim().toLowerCase() === "payg";

/** The categories with spend, biggest first. Does not change its input. */
export function spendByCategory(wallet: PaygWallet): PaygMeterSpend[] {
  return (wallet.spendByMeter ?? [])
    .filter((s) => s.spentUsd > 0)
    .sort((a, b) => b.spentUsd - a.spentUsd);
}

/** The most recent ledger entries, in the order the backend sent them. */
export function recentLedger(wallet: PaygWallet): PaygLedgerEntry[] {
  return (wallet.ledger ?? []).slice(0, RECENT_LEDGER_LIMIT);
}

/** An unknown balance (null) is never low: it is unknown. */
export const isLowBalance = (balanceUsd: number | null): boolean =>
  balanceUsd !== null && balanceUsd < LOW_BALANCE_USD;

export interface LedgerEntryView {
  key: string;
  label: string;
  /** Empty when the entry has no date. */
  when: string;
  /** NaN when the backend sent no usable amount. */
  amountUsd: number;
}

/**
 * What a ledger row shows. The backend sends signed micro-USD, not an
 * `amountUsd` field; an entry without one has an unknown (NaN) amount.
 */
export function ledgerEntryView(
  entry: PaygLedgerEntry,
  index: number
): LedgerEntryView {
  const label = describeLedgerEntry(entry);
  return {
    key: entry.id ?? `${label}-${index}`,
    label,
    when:
      typeof entry.createdAt === "string"
        ? new Date(entry.createdAt).toLocaleDateString()
        : "",
    amountUsd:
      typeof entry.deltaMicroUsd === "number"
        ? entry.deltaMicroUsd / 1_000_000
        : NaN,
  };
}

/**
 * The prefilled top-up amount for a `?topup=<shortfall>` deep link: the
 * shortfall rounded up and clamped to the range the handler accepts. Null when
 * the link carries no usable number.
 */
export function topUpAmountFromParam(raw: string | null | undefined) {
  if (!raw) return null;
  const amount = Number(raw);
  if (!Number.isFinite(amount)) return null;
  return String(
    Math.min(TOP_UP_MAX_USD, Math.max(TOP_UP_MIN_USD, Math.ceil(amount)))
  );
}

/** The amount to charge from the dialog's text, or null when out of range. */
export function parseTopUpAmount(text: string): number | null {
  const amount = Number(text);
  if (!Number.isFinite(amount)) return null;
  if (amount < TOP_UP_MIN_USD || amount > TOP_UP_MAX_USD) return null;
  return amount;
}

export interface PaygWalletView {
  /** Null when the backend sent no usable balance: render unknown, never $0. */
  balanceUsd: number | null;
  spend: PaygMeterSpend[];
  ledger: LedgerEntryView[];
  lowBalance: boolean;
}

/** Everything the wallet card shows, derived once per wallet. */
export function paygWalletView(wallet: PaygWallet): PaygWalletView {
  return {
    balanceUsd: wallet.balanceUsd,
    spend: spendByCategory(wallet),
    ledger: recentLedger(wallet).map(ledgerEntryView),
    lowBalance: isLowBalance(wallet.balanceUsd),
  };
}
