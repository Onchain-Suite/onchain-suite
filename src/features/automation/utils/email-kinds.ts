import { isJsonObject } from "@/lib/utils";

import type { EmailDomainSummary } from "@/features/audience/audience.service";
import type { EmailKindCounts } from "@/features/automation/contracts/stats";

const KIND_KEYS = [
  "company",
  "personal",
  "disposable",
  "wallet_placeholder",
  "invalid",
  "unknown",
] as const;

const count = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : null;

/**
 * The `emailKinds` object off `/automations/:id/stats` or
 * `/automations/metrics`. Null when the backend sent null (the count query
 * failed), sent nothing (an older backend), or sent something malformed: all
 * three mean "we do not know", and the UI must say "—" rather than show a 0
 * that reads as "no company emails".
 */
export const readEmailKinds = (raw: unknown): EmailKindCounts | null => {
  if (!isJsonObject(raw)) return null;
  const out = {} as Record<(typeof KIND_KEYS)[number], number>;
  for (const key of KIND_KEYS) {
    const n = count(raw[key]);
    if (n === null) return null;
    out[key] = n;
  }
  const sum = KIND_KEYS.reduce((acc, key) => acc + out[key], 0);
  return { ...out, total: count(raw.total) ?? sum };
};

export interface EmailKindFigure {
  key: string;
  label: string;
  /** Formatted count, or "—" when the counts are unavailable. */
  value: string;
}

const UNAVAILABLE = "—";

const fmt = (kinds: EmailKindCounts | null, key: keyof EmailKindCounts) =>
  kinds ? kinds[key].toLocaleString() : UNAVAILABLE;

/** The two headline figures: what the panel is for. */
export const primaryEmailKindFigures = (
  kinds: EmailKindCounts | null
): EmailKindFigure[] => [
  { key: "company", label: "Company email", value: fmt(kinds, "company") },
  { key: "personal", label: "Personal email", value: fmt(kinds, "personal") },
];

/** The rest, shown smaller: real but not the question being asked. */
export const secondaryEmailKindFigures = (
  kinds: EmailKindCounts | null
): EmailKindFigure[] => [
  { key: "disposable", label: "Disposable", value: fmt(kinds, "disposable") },
  {
    key: "wallet_placeholder",
    label: "Wallet only",
    value: fmt(kinds, "wallet_placeholder"),
  },
  { key: "invalid", label: "Invalid", value: fmt(kinds, "invalid") },
  { key: "unknown", label: "Unknown", value: fmt(kinds, "unknown") },
];

/**
 * The contacts the company-vs-consumer split leaves out, as a sentence, so
 * "of 700 emails on file" does not read as the whole audience. Null when the
 * backend sent no `byKind` or nothing was left out.
 */
export const domainSummaryExclusions = (
  summary: EmailDomainSummary | undefined
): string | null => {
  const byKind = summary?.byKind;
  if (!byKind) return null;
  const parts = [
    { n: byKind.wallet_placeholder, label: "wallet-only" },
    { n: byKind.invalid, label: "invalid" },
    { n: byKind.unknown, label: "unclassified" },
  ].filter((part) => Number.isFinite(part.n) && part.n > 0);
  if (parts.length === 0) return null;
  return `Not counted: ${parts
    .map((part) => `${part.n.toLocaleString()} ${part.label}`)
    .join(", ")}.`;
};
