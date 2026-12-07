import {
  BUILDER_BADGES,
  type BuilderBadgeStyle,
  DRAFT_BADGE,
  NAME_MAX_CH,
  NAME_MIN_CH,
} from "@/automation/constants/builder-bar";

/** Badge for a status; unknown or missing statuses are drafts. */
export function badgeFor(status: string): BuilderBadgeStyle {
  return Object.hasOwn(BUILDER_BADGES, status)
    ? BUILDER_BADGES[status]
    : DRAFT_BADGE;
}

/** Width in ch for the name input: text length plus padding, clamped. */
export function nameWidthCh(name: string): number {
  return Math.min(NAME_MAX_CH, Math.max(NAME_MIN_CH, name.length + 2));
}
