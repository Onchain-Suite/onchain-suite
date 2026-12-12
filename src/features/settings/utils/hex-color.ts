const HEX_COLOR = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * A hex colour as typed (`#RGB` or `#RRGGBB`, leading `#` optional, outer
 * whitespace ignored) to canonical `#RRGGBB` uppercase, or null when it is
 * not a colour (empty, 4/5/7 digits, non-hex characters, inner whitespace).
 */
export function normalizeHexColor(raw: string): string | null {
  const match = HEX_COLOR.exec(raw.trim());
  if (!match) return null;
  const digits = match[1].toUpperCase();
  const full =
    digits.length === 3 ? [...digits].map((d) => d + d).join("") : digits;
  return `#${full}`;
}
