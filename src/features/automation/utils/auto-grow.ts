export interface GrowResult {
  /** Height in px to apply to the textarea. */
  height: number;
  /** Scrollbar only once the cap is hit. */
  overflowY: "auto" | "hidden";
}

/**
 * Height for a textarea whose content is `scrollHeight` tall: at least
 * `minHeight`, at most `maxHeight` (0 = uncapped), scrolling only past the cap.
 */
export function growHeight(
  scrollHeight: number,
  minHeight: number,
  maxHeight: number
): GrowResult {
  const next = Math.max(minHeight, scrollHeight);
  const capped = maxHeight > 0 ? Math.min(next, maxHeight) : next;
  return {
    height: capped,
    overflowY: maxHeight > 0 && next > maxHeight ? "auto" : "hidden",
  };
}
