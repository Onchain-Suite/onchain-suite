import type { PropertySelectOption } from "@/automation/types/property-select";

/** Option highlighted when the menu opens: the selected one, else the first. */
export function initialActiveIndex(
  options: PropertySelectOption[],
  value: string
): number {
  const idx = options.findIndex((o) => o.value === value);
  return idx >= 0 ? idx : 0;
}

/**
 * Where the highlight goes for a navigation key, or null when the key is not
 * a navigation key. Clamped to the list; an empty list yields -1 for the
 * downward keys, as there is nothing to highlight.
 */
export function navigatedIndex(
  key: string,
  active: number,
  length: number
): number | null {
  switch (key) {
    case "ArrowDown":
      return Math.min(length - 1, active + 1);
    case "ArrowUp":
      return Math.max(0, active - 1);
    case "Home":
      return 0;
    case "End":
      return length - 1;
    default:
      return null;
  }
}

/** Stable list key: the value, or the label for the "empty value" option. */
export const optionKey = (opt: PropertySelectOption) => opt.value || opt.label;
