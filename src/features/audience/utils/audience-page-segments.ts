import { isJsonObject } from "@/lib/utils";

import type { AudienceSegment } from "../audience.service";
import {
  SUPPRESSED_SEGMENT_NAME,
  SUPPRESSED_TAG_NAME,
} from "../constants/audience-page";
import type { TagRef } from "../types/audience-page";
import { isRuleSegment } from "./segment-rules";

/**
 * The server materializes the suppression list as a system segment; keep it
 * out of the Lists tab (it belongs only in the Suppressed tab).
 */
export const isSuppressionSegment = (seg: AudienceSegment): boolean => {
  const criteria = isJsonObject(seg.criteria) ? seg.criteria : null;
  if (criteria && typeof criteria.system === "string") {
    return criteria.system.toLowerCase() === "suppressed";
  }
  return seg.name.trim().toLowerCase() === SUPPRESSED_SEGMENT_NAME;
};

export const visibleListSegments = (
  segments: AudienceSegment[]
): AudienceSegment[] => segments.filter((s) => !isSuppressionSegment(s));

/** A rule list picks its own members, so only hand-picked lists accept adds. */
export const handPickedListSegments = (
  segments: AudienceSegment[]
): AudienceSegment[] => segments.filter((s) => !isRuleSegment(s));

/**
 * Tag ids that back a list. A list is a tag-backed segment
 * (criteria.tagIds -> a backing tag); that tag is an implementation detail,
 * not a user tag. Keyed by id, not name, so renaming a list (which doesn't
 * rename its backing tag) can't leak it back in.
 */
export function listBackingTagIds(segments: AudienceSegment[]): Set<string> {
  const ids = new Set<string>();
  for (const seg of segments) {
    const crit = isJsonObject(seg.criteria) ? seg.criteria : null;
    const tagIds = crit && Array.isArray(crit.tagIds) ? crit.tagIds : [];
    for (const id of tagIds) {
      if (typeof id === "string" && id.length > 0) ids.add(id);
    }
  }
  return ids;
}

/** Real user tags only: drops the suppression tag and every list-backing tag. */
export function userTagNames(
  tags: TagRef[],
  backingIds: ReadonlySet<string>
): string[] {
  return tags
    .filter((t) => t.name.toLowerCase() !== SUPPRESSED_TAG_NAME)
    .filter((t) => !backingIds.has(t.id))
    .map((t) => t.name);
}

interface RawTag {
  id?: unknown;
  name?: unknown;
}

/** Normalizes raw tag objects to `{ id, name }`, dropping unnamed ones. */
export function toTagRefs(items: readonly RawTag[]): TagRef[] {
  return items
    .map((t) => ({ id: String(t.id ?? ""), name: String(t.name ?? "") }))
    .filter((t) => t.name.length > 0);
}

/** The page to show: the requested one, clamped to the last page that exists. */
export function clampPage(page: number, count: number, size: number): number {
  return Math.min(page, Math.max(1, Math.ceil(count / size)));
}

export function pageSlice<T>(items: T[], page: number, size: number): T[] {
  return items.slice((page - 1) * size, page * size);
}
