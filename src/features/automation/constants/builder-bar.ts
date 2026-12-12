export interface BuilderBadgeStyle {
  cls: string;
  text: string;
}

/** Status badge per automation status; anything else reads as a draft. */
export const BUILDER_BADGES: Record<string, BuilderBadgeStyle> = {
  active: { cls: "ab-badge--live", text: "Live" },
  paused: { cls: "ab-badge--paused", text: "Paused" },
};

export const DRAFT_BADGE: BuilderBadgeStyle = {
  cls: "ab-badge--draft",
  text: "Draft",
};

export const PUBLISH_TITLE =
  "Save and make these changes live. The running automation only follows the published version.";

/** The name input grows with its text, between these widths (in ch). */
export const NAME_MIN_CH = 12;
export const NAME_MAX_CH = 34;
