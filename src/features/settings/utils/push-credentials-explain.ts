/**
 * Provider error strings are opaque; pair the verbatim `lastError` with a
 * plain-language explanation of what the customer should actually do.
 */
export function explainPushError(lastError: string | null): string | null {
  if (!lastError) return null;
  const map: [RegExp, string][] = [
    [
      /InvalidProviderToken/i,
      "Apple rejected this key. Check the Key ID, or generate a new key.",
    ],
    [/TopicDisallowed/i, "This bundle ID doesn't belong to that team."],
    [/could not sign APNs token/i, "That doesn't look like a valid .p8 file."],
    [
      /PERMISSION_DENIED/i,
      "This service account can't reach that Firebase project.",
    ],
  ];
  for (const [re, msg] of map) {
    if (re.test(lastError)) return msg;
  }
  return null;
}
