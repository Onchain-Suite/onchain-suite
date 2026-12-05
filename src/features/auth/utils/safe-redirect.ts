/**
 * Turns an untrusted `?redirectTo=` value into a same-origin app path, or null.
 *
 * Used after sign-in, sign-up and email verification, where `redirectTo`
 * carries the page to return to (e.g. an invite accept link). A naive
 * "starts with / but not //" check lets `/\evil.com` through: browsers read a
 * backslash as a slash, so it navigates to `//evil.com`. This rejects any
 * backslash or control character, then resolves the value against a fixed
 * origin and keeps it only if it stays on that origin.
 */
const PROBE_ORIGIN = "https://app.invalid";

// Backslashes and ASCII control characters (tab, newline etc. are stripped by
// URL parsers, so "/\t/evil.com" would otherwise become "//evil.com").
// eslint-disable-next-line no-control-regex
const UNSAFE_CHARS = /[\\\u0000-\u001f\u007f]/;

export function safeRedirectPath(
  raw: string | null | undefined
): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (UNSAFE_CHARS.test(value)) return null;

  let url: URL;
  try {
    url = new URL(value, PROBE_ORIGIN);
  } catch {
    return null;
  }
  if (url.origin !== PROBE_ORIGIN) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}
