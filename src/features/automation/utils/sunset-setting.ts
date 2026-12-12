/**
 * Whether unengaged contacts are skipped ("sunset"): the server's value first,
 * then what the graph says, then the default (skip them).
 */
export function resolveSunset(
  server: boolean | undefined,
  fromSettings: unknown
): boolean {
  if (typeof server === "boolean") return server;
  return typeof fromSettings === "boolean" ? fromSettings : true;
}
