const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * An email as the API takes it (trimmed, lower-cased), or null when what was
 * typed is not shaped like one: something before an `@`, and a dotted domain
 * after it. Stricter than the browser's own `type="email"` check, which lets
 * `a@b` through.
 */
export function parseEmailInput(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  return EMAIL_SHAPE.test(email) ? email : null;
}
