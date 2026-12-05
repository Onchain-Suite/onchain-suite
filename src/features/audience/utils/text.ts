import { KEY_ACRONYMS } from "@/audience/constants/attribute-keys";

export const toTitleCase = (value: string) => {
  return value
    .split(/[\s._-]+/g)
    .filter((p) => p.length > 0)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join(" ");
};

/**
 * Humanize a raw attribute key (`wallet_age_days`, `firstSeenAt`) into a
 * readable label ("Wallet Age Days", "First Seen At"). Known crypto acronyms
 * are upper-cased.
 */
export function prettifyKey(key: string): string {
  const spaced = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2");
  return spaced
    .split(/[\s._-]+/g)
    .filter((part) => part.length > 0)
    .map((part) => {
      const lower = part.toLowerCase();
      if (KEY_ACRONYMS.has(lower)) return lower.toUpperCase();
      return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
    })
    .join(" ");
}

export function hashHue(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  const next = Math.abs(hash) % 360;
  return Number.isFinite(next) ? next : 210;
}
