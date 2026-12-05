/**
 * One number-formatting policy for the dashboard's stat surfaces (Intelligence
 * first). Pure, no React, so every rule below is unit tested.
 *
 * - Missing is not zero. `null`, `undefined`, `NaN` and `Infinity` render as
 *   MISSING ("-"), never "0", so "we don't know" cannot read as "none".
 * - USD: 2 decimal places ("$1,234.56"). Compact ("$1.2K", "$3.4M") only when
 *   the caller asks for it, because the label says so. A real amount below a
 *   cent reads "<$0.01", never "$0.00".
 * - Percent: 1 decimal place ("12.5%"). Input is already a percent (12.5), or
 *   a 0..1 ratio via {@link formatRatioAsPercent}. A real non-zero share below
 *   the shown precision reads "<0.1%".
 * - Token amounts: significant digits for the size: thousands get 2 dp with
 *   separators, units get up to 4 dp, sub-unit amounts keep 4 significant
 *   digits, and dust below 0.000001 reads "<0.000001", never "0.00".
 * - Counts: whole numbers with thousands separators ("12,345").
 * - `-0` is formatted as 0 (no "-$0.00").
 */

export const MISSING = "-";

const toFinite = (n: unknown): number | null => {
  if (typeof n === "number") return Number.isFinite(n) ? n : null;
  if (typeof n === "string" && n.trim().length > 0) {
    const parsed = Number(n);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

const COMPACT_SCALE: Record<string, number> = {
  K: 1e3,
  M: 1e6,
  B: 1e9,
  T: 1e12,
};
const PLAIN_NUMBER = /^(?:\d{1,3}(?:,\d{3})+|\d+)?(?:\.\d+)?$/;
const SCIENTIFIC = /^(?:\d+\.?\d*|\.\d+)[eE][+-]?\d+$/;

/**
 * Parses a displayed numeric cell back to a number, or null when it is not
 * unambiguously one. Accepts: plain numbers, thousands separators ("1,234.5"),
 * scientific notation ("1e5"), a sign, a leading currency symbol ("$", the
 * USD/EUR/GBP/JPY forms the formatter emits), a trailing "%" (the value stays in
 * percent units, as formatPercent expects) and the compact suffixes K/M/B/T that
 * the compact formatters above print. Anything else (ranges like "5-6", free
 * text, bad grouping) is null: unknown is never coerced to 0 or to the digits
 * that happen to be in it.
 */
export function parseDisplayNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  let text = value.trim();
  let sign = 1;
  if (text.startsWith("-") || text.startsWith("+")) {
    if (text[0] === "-") sign = -1;
    text = text.slice(1).trimStart();
  }
  text = text.replace(/^[$€£¥]/, "");
  text = text.replace(/%$/, "");
  let scale = 1;
  const suffix = text.slice(-1);
  if (suffix in COMPACT_SCALE) {
    scale = COMPACT_SCALE[suffix];
    text = text.slice(0, -1);
  }
  if (!text) return null;
  let parsed: number;
  if (PLAIN_NUMBER.test(text) && /\d/.test(text)) {
    parsed = Number(text.replace(/,/g, ""));
  } else if (scale === 1 && SCIENTIFIC.test(text)) {
    parsed = Number(text);
  } else {
    return null;
  }
  const result = sign * parsed * scale;
  return Number.isFinite(result) ? result : null;
}

/** `-0` → `0`, everything else unchanged. */
const unsign = (n: number): number => (Object.is(n, -0) ? 0 : n);

const USD_2DP = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const USD_COMPACT = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
const COUNT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const COUNT_COMPACT = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** USD to 2 dp; `compact` switches to K/M/B at $1,000 and above. */
export function formatUsd(
  value: unknown,
  opts: { compact?: boolean } = {}
): string {
  const n = toFinite(value);
  if (n === null) return MISSING;
  const v = unsign(n);
  if (v !== 0 && Math.abs(v) < 0.005) return v < 0 ? "-<$0.01" : "<$0.01";
  if (opts.compact && Math.abs(v) >= 1000) return USD_COMPACT.format(v);
  return USD_2DP.format(v);
}

/** A value that is already a percent (12.5 → "12.5%"). */
export function formatPercent(value: unknown): string {
  const n = toFinite(value);
  if (n === null) return MISSING;
  const v = unsign(n);
  if (v !== 0 && Math.abs(v) < 0.05) return v < 0 ? "-<0.1%" : "<0.1%";
  return `${unsign(Number(v.toFixed(1))).toFixed(1)}%`;
}

/** A 0..1 ratio shown as a percent (0.125 → "12.5%"). */
export function formatRatioAsPercent(value: unknown): string {
  const n = toFinite(value);
  return n === null ? MISSING : formatPercent(n * 100);
}

/** A whole count with separators; `compact` switches to K/M at 10,000. */
export function formatCount(
  value: unknown,
  opts: { compact?: boolean } = {}
): string {
  const n = toFinite(value);
  if (n === null) return MISSING;
  const v = unsign(Math.round(n));
  if (opts.compact && Math.abs(v) >= 10_000) return COUNT_COMPACT.format(v);
  return COUNT.format(unsign(v));
}

const DUST = 0.000001;

/**
 * An already-scaled token amount (1.5 ETH, not 1.5e18 wei) with precision that
 * fits its size. Scaling raw base units by decimals is the backend's job
 * (`<key>_formatted`); this only decides how many digits a person sees.
 */
export function formatTokenAmount(value: unknown): string {
  const n = toFinite(value);
  if (n === null) return MISSING;
  const v = unsign(n);
  if (v === 0) return "0";
  const abs = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  if (abs < DUST) return `${sign}<0.000001`;
  if (abs >= 1000) {
    return `${sign}${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(abs)}`;
  }
  if (abs >= 1) {
    return `${sign}${new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 }).format(abs)}`;
  }
  return `${sign}${new Intl.NumberFormat("en-US", { maximumSignificantDigits: 4 }).format(abs)}`;
}

/**
 * A generic measured number (report stats, chart ticks) when its unit is not
 * known: whole numbers as counts, fractions to 2 dp, tiny non-zero values as
 * "<0.01". `compact` uses K/M/B at 1,000 and above.
 */
export function formatNumber(
  value: unknown,
  opts: { compact?: boolean } = {}
): string {
  const n = toFinite(value);
  if (n === null) return MISSING;
  const v = unsign(n);
  if (opts.compact && Math.abs(v) >= 1000) {
    return new Intl.NumberFormat("en-US", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(v);
  }
  if (v !== 0 && Math.abs(v) < 0.005) return v < 0 ? "-<0.01" : "<0.01";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(v);
}

/** Which formatter a column's name implies, for tables whose cells are untyped. */
export type NumberKind =
  | "usd"
  | "percent"
  | "count"
  | "token"
  | "number"
  /** Identifiers that look numeric (chain id, block, year): shown verbatim. */
  | "raw";

/**
 * Infer a column's unit from its name. Conservative: only names that say what
 * they are (`*_usd`, `*_count`, `*_pct`) get a unit; everything else is a
 * plain number. A ratio column cannot be told from a percent one by name, so
 * `rate`/`ratio` stay plain numbers rather than risk printing 0.12 as "0.1%".
 */
export function numberKindForColumn(column: string): NumberKind {
  // A window suffix names the period, not the unit: `volume_last_90d` is a
  // volume, `transaction_count_90d` a count (map D19).
  const c = column.toLowerCase().replace(/_(last_)?\d+d$/, "");
  if (/(^id$|_id$|^block|_block$|year|nonce|decimals|chainid)/.test(c))
    return "raw";
  if (
    /(^|_)(usd|revenue|ltv|portfolio_value|value_usd|quote|volume)(_|$)|_usd$|usd_/.test(
      c
    )
  ) {
    return "usd";
  }
  if (/(_pct|_percent|percentage)$/.test(c) || c === "pct" || c === "percent") {
    return "percent";
  }
  if (
    /(^|_)(count|total_count|holders|wallets|transactions|txs|tx_count)$/.test(
      c
    )
  ) {
    return "count";
  }
  if (/(_formatted|^balance$|^amount$|_balance$|_amount$)/.test(c))
    return "token";
  return "number";
}

/**
 * A raw token balance in base units (decimal or hex string, or a number)
 * scaled by its decimals: "1500000" at 6 decimals is 1.5. Exact BigInt
 * arithmetic, so an 18-decimal wei balance does not lose its digits before it
 * is rounded for display. Null when it is not a whole number of base units or
 * the decimals are not a sane integer.
 */
export function scaleTokenBalance(
  raw: unknown,
  decimals: unknown
): number | null {
  const d = typeof decimals === "string" ? Number(decimals) : decimals;
  if (typeof d !== "number" || !Number.isInteger(d) || d < 0 || d > 77)
    return null;
  let units: bigint;
  try {
    if (typeof raw === "number") {
      if (!Number.isSafeInteger(raw)) return null;
      units = BigInt(raw);
    } else if (
      typeof raw === "string" &&
      /^(-?\d+|0x[0-9a-f]+)$/i.test(raw.trim())
    ) {
      units = BigInt(raw.trim());
    } else {
      return null;
    }
  } catch {
    return null;
  }
  const negative = units < BigInt(0);
  const abs = negative ? -units : units;
  const base = BigInt(10) ** BigInt(d);
  const whole = abs / base;
  const frac = (abs % base).toString().padStart(d, "0").slice(0, 18);
  const n = Number(`${whole.toString()}${d > 0 ? `.${frac}` : ""}`);
  if (!Number.isFinite(n)) return null;
  return negative ? -n : n;
}

/** Format a number by the kind its column implies. */
export function formatByKind(value: unknown, kind: NumberKind): string {
  switch (kind) {
    case "usd":
      return formatUsd(value);
    case "percent":
      return formatPercent(value);
    case "count":
      return formatCount(value);
    case "token":
      return formatTokenAmount(value);
    case "raw":
      return value === null || value === undefined ? MISSING : String(value);
    default:
      return formatNumber(value);
  }
}
