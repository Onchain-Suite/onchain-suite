/**
 * Generates initials from a full name, supporting Unicode and various name formats.
 * @param name - The full name to generate initials from
 * @returns A string containing the initials (max 2 characters)
 */
export function getInitials(name: string): string {
  if (!name || name.trim() === "") {
    return "U"; // Default for "User"
  }

  const trimmedName = name.trim();

  // Handle hyphenated names by treating hyphens as separators
  const nameParts = trimmedName.split(/[\s-]+/);

  // Filter out empty parts
  const validParts = nameParts.filter((part) => part.length > 0);

  if (validParts.length === 0) return "U";

  // Single name: take first two characters (handling surrogate pairs/unicode)
  if (validParts.length === 1) {
    const [part] = validParts;
    // Use iterator to correctly handle unicode characters (like emojis or non-latin scripts)
    const chars = [...part];
    return (chars[0] + (chars.length > 1 ? chars[1] : "")).toUpperCase();
  }

  // Multiple names: take first character of first and last name
  const [firstPart, ...restParts] = validParts;
  const lastPart =
    restParts.length > 0 ? restParts[restParts.length - 1] : firstPart;
  const [firstInitial] = [...firstPart];
  const [lastInitial] = [...lastPart];

  return (firstInitial + lastInitial).toUpperCase();
}

/**
 * Generates a deterministic color based on a user ID or string.
 * Ensures WCAG 2.1 AA compliance for contrast against white text.
 * @param id - The unique identifier (e.g., user ID)
 * @returns A hex color string
 */
export function getAvatarColor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }

  // Generate color HSL
  // Hue: 0-360 based on hash
  const h = Math.abs(hash) % 360;
  // Saturation: 60-80% for vibrancy
  const s = 60 + (Math.abs(hash) % 20);
  // Lightness: start at 30-45%, then darken until white initials pass WCAG AA
  // (4.5:1). HSL lightness is not perceived brightness: a green or yellow at
  // 43% is far lighter than a blue, so a fixed range alone fails on those hues.
  let l = 30 + (Math.abs(hash) % 15);
  while (l > 10 && contrastWithWhite(h, s, l) < 4.5) l -= 1;

  return `hsl(${h}, ${s}%, ${l}%)`;
}

/**
 * Formats display name ensuring proper capitalization
 */
export function formatDisplayName(name: string): string {
  if (!name || name.trim() === "") {
    return "User";
  }

  return name
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Checks if a URL is a valid image URL
 */
export function isValidImageUrl(url: string | null | undefined): boolean {
  if (!url || url.trim() === "") {
    return false;
  }

  const placeholderPatterns = [
    /placeholder/i,
    /example\.com/i,
    /avatar\.svg/i,
    /gravatar\.com.*d=blank/i,
  ];

  if (placeholderPatterns.some((pattern) => pattern.test(url))) {
    return false;
  }

  // Any real URL is worth attempting - a host allowlist here silently
  // rejected OAuth avatar hosts (e.g. lh3.googleusercontent.com) in
  // production. Broken images fall back via the <img> onError handler.
  return /^(https?:\/\/|data:image\/|blob:|\/)/i.test(url.trim());
}

/** WCAG contrast ratio of white text on an HSL background. */
export function contrastWithWhite(h: number, s: number, l: number): number {
  const sat = s / 100;
  const light = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(light, 1 - light);
  const channel = (n: number) =>
    light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const lin = (v: number) =>
    v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  const lum =
    0.2126 * lin(channel(0)) +
    0.7152 * lin(channel(8)) +
    0.0722 * lin(channel(4));
  return 1.05 / (lum + 0.05);
}
