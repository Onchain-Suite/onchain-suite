/** Where the browser is now, so a hosted page returns to the same environment. */
export function currentOrigin(): string {
  return typeof window !== "undefined" ? window.location.origin : "";
}
