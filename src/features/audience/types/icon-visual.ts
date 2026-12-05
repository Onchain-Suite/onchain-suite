/**
 * A visual identity for one on-chain icon chip (a chain, a DeFi protocol, a
 * token): a short abbreviation and a brand color, plus an optional logo URL for
 * chips we have a real image for. Curated for what we recognize; anything else
 * falls back to its label's initials on a deterministic hue, so a new/unknown
 * value still renders a distinct chip rather than vanishing.
 */
export interface IconVisual {
  /** Full display label, e.g. "Ethereum" / "Aave". */
  label: string;
  /** 2-4 char chip text, e.g. "ETH" / "AAVE". */
  abbr: string;
  /** Chip background color (brand color, or a derived hue for unknowns). */
  color: string;
  /** Ordered logo sources; the chip tries each and falls back to `abbr` once
   *  they're all exhausted. E.g. a token → [its own logo, its chain icon]. */
  logoUrls?: string[];
}

/** @deprecated Use {@link IconVisual}. Kept as an alias for existing callers. */
export type ChainVisual = IconVisual;
