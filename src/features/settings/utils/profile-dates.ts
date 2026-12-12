export type ProfileDateMonth = "short" | "long";

/**
 * A locale date ("Jul 1, 2026"), or null when the value is missing or not a
 * parseable date, so callers fall back to their own copy.
 */
export function formatProfileDate(
  value: string | null | undefined,
  month: ProfileDateMonth
): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString(undefined, {
    month,
    day: "numeric",
    year: "numeric",
  });
}
