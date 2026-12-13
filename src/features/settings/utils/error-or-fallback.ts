/**
 * The message to toast for a failed mutation: an Error's own message, else the
 * given fallback (a rejected string, `undefined` or any non-Error value has no
 * message worth showing).
 */
export function errorOrFallback(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}
