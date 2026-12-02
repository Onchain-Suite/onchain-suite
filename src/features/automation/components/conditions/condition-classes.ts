/*
 * Tailwind classes shared by the condition editor's pieces, on the same theme
 * tokens as the builder's step panel (`property-select.tsx`), so a condition
 * reads as part of the panel it sits in. No new colours.
 */

/** One rule. */
export const CONDITION_ROW_CLASS =
  "flex items-start gap-2 rounded-xl border border-border bg-background p-3";

/** A sub-group of rules. */
export const CONDITION_GROUP_CLASS =
  "space-y-2 rounded-xl border border-dashed border-border bg-muted/30 p-2.5";

/** "Add a rule", "Add a group", "Convert…". */
export const CONDITION_LINK_CLASS =
  "text-xs font-medium text-primary transition-colors hover:text-primary/80";

/** A short run of text and inputs on one line ("in the last 7 days"). */
export const CONDITION_INLINE_CLASS =
  "flex items-center gap-2 text-xs text-muted-foreground";

export const CONDITION_ERROR_CLASS = "text-[11px] leading-5 text-destructive";

export const CONDITION_WARN_CLASS = "text-[11px] leading-5 text-amber-500";

/** Two controls side by side. */
export const CONDITION_PAIR_CLASS = "grid grid-cols-2 gap-2";

export const chipClass = (on: boolean): string =>
  `rounded-full border px-2.5 py-1 text-xs transition-colors ${
    on
      ? "border-primary bg-primary/10 text-primary"
      : "border-border bg-background text-muted-foreground hover:text-foreground"
  }`;
