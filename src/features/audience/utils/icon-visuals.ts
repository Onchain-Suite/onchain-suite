import {
  CHAIN_VISUALS,
  PROTOCOL_LOGO_SLUG,
  PROTOCOL_VISUALS,
} from "@/audience/constants/icon-visuals";
import { PROTOCOL_REGISTRY } from "@/audience/protocols.generated";
import type { IconVisual } from "@/audience/types/icon-visual";
import { resolveChainLabel } from "@/audience/utils/chain-label";
import { chainLogoUrls } from "@/audience/utils/chain-logos";
import { hashHue, toTitleCase } from "@/audience/utils/text";

/** Initials for an unknown value: first N chars of the label, upper-cased. */
function iconInitials(label: string, take = 3): string {
  const clean = label.replace(/[^a-zA-Z0-9]/g, "");
  return (clean.slice(0, take) || "?").toUpperCase();
}

/**
 * Resolve a raw chain value (slug/name/ticker) to its {@link IconVisual}.
 * Returns null only for a blank/non-string input; every present chain gets a
 * chip - curated brand color when known, a deterministic hue otherwise, with
 * real logos layered on (see ./chain-logos).
 */
export function chainVisual(input: unknown): IconVisual | null {
  const label = resolveChainLabel(input);
  if (!label || typeof input !== "string") return null;
  const key = input.trim().toLowerCase();
  const bare = key.replace(/-(mainnet|testnet|sepolia|goerli|devnet)$/, "");
  const curated = CHAIN_VISUALS[key] ?? CHAIN_VISUALS[bare];
  const logoUrls = chainLogoUrls(label);
  if (curated) return { label, ...curated, logoUrls };
  return {
    label,
    abbr: iconInitials(label),
    color: `hsl(${hashHue(label)} 62% 45%)`,
    logoUrls,
  };
}

function protocolLogoUrls(label: string): string[] {
  const slug = PROTOCOL_LOGO_SLUG[label];
  return slug
    ? [`https://icons.llamao.fi/icons/protocols/${slug}?w=48&h=48`]
    : [];
}

/**
 * Resolve a DeFi protocol slug (`aave_v3`, `uniswap-v3`, `compound_v2`) to its
 * {@link IconVisual} for the Apps column. Strips the trailing version so a
 * protocol's markets share one chip; unknown protocols fall back to a
 * title-cased label + initials on a deterministic hue. A real logo is layered
 * on when we have one. Null for blank input.
 */
export function protocolVisual(input: unknown): IconVisual | null {
  if (typeof input !== "string") return null;
  const key = input.trim().toLowerCase();
  if (!key) return null;
  // Strip a trailing version token: aave_v3 → aave, uniswap-v3 → uniswap.
  const family = key.replace(/[_-]v?\d+(\.\d+)?$/, "");
  // 1. Curated: hand-picked brand color + logo for the best-known protocols.
  const curated = PROTOCOL_VISUALS[key] ?? PROTOCOL_VISUALS[family];
  if (curated) return { ...curated, logoUrls: protocolLogoUrls(curated.label) };
  // 2. DefiLlama registry (~110 top protocols, saved locally): proper brand name
  //    + logo, derived color. Match on the normalized slug or brand token.
  const registryEntry =
    PROTOCOL_REGISTRY[key.replace(/[^a-z0-9]/g, "")] ??
    PROTOCOL_REGISTRY[family.replace(/[^a-z0-9]/g, "")];
  if (registryEntry) {
    return {
      label: registryEntry.name,
      abbr: iconInitials(registryEntry.name, 4),
      color: `hsl(${hashHue(registryEntry.name)} 55% 42%)`,
      logoUrls: [
        `https://icons.llamao.fi/icons/protocols/${registryEntry.slug}?w=48&h=48`,
      ],
    };
  }
  // 3. Fallback: a title-cased label on a deterministic hue, no logo.
  const label = toTitleCase(family.replace(/[_-]+/g, " "));
  return {
    label: label || key,
    abbr: iconInitials(label || key, 4),
    color: `hsl(${hashHue(family)} 55% 42%)`,
  };
}
