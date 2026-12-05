import { isJsonObject } from "@/lib/utils";

import { pickString, unwrapData } from "./json-pick";
import type { audienceService, AudienceTag } from "@/audience";
import type { List, Segment } from "@/campaigns/types";
import { parseReachable, tagSelectionId } from "@/campaigns/utils/audience";
import type { IntelligenceSegment } from "@/intelligence";

type AudienceSegmentRow = Awaited<
  ReturnType<typeof audienceService.listSegments>
>[number];

export const toCampaignSegment = (value: unknown): Segment | null => {
  if (!isJsonObject(value)) return null;
  const id = pickString(value.id);
  const name = pickString(value.name, value.title, value.label);
  if (!id || !name) return null;

  return {
    id,
    name,
    reachable: parseReachable(value),
    // Intelligence segments carry their member count as `size` (derived) or
    // `matchCount`, NOT `count`/`totalProfiles` - reading the wrong field is why
    // every segment showed 0. `size` is null for lazily-resolved rule segments.
    count:
      typeof value.count === "number"
        ? value.count
        : typeof value.size === "number"
          ? value.size
          : typeof value.matchCount === "number"
            ? value.matchCount
            : typeof value.totalProfiles === "number"
              ? value.totalProfiles
              : 0,
    starred: Boolean(value.starred ?? value.isStarred ?? false),
  };
};

export const normalizeIntelligenceSegments = (
  payload: unknown
): IntelligenceSegment[] => {
  const root = unwrapData(payload);
  if (Array.isArray(root)) return root as IntelligenceSegment[];
  if (isJsonObject(root) && Array.isArray(root.items)) {
    return root.items as IntelligenceSegment[];
  }
  if (isJsonObject(root) && Array.isArray(root.data)) {
    return root.data as IntelligenceSegment[];
  }
  return [];
};

/** `select` for the intelligence segment list. */
export const selectCampaignSegments = (response: unknown): Segment[] =>
  normalizeIntelligenceSegments(response)
    .map(toCampaignSegment)
    .filter((item): item is Segment => !!item);

/** `select` for audience tags, offered as `tag:<name>` selections. */
export const selectTagLists = (rows: AudienceTag[]): List[] =>
  rows
    .filter(
      (t): t is AudienceTag =>
        isJsonObject(t) && typeof t.name === "string" && t.name.length > 0
    )
    .map((t): List => ({
      id: tagSelectionId(t.name),
      name: t.name,
      count:
        typeof t.count === "number"
          ? t.count
          : typeof t.profileCount === "number"
            ? t.profileCount
            : typeof t.countProfiles === "number"
              ? t.countProfiles
              : 0,
      starred: false,
      reachable: parseReachable(t),
    }));

/** `select` for saved audience Lists; the system suppression list is excluded
 *  (it lives in the Suppressed tab only). */
export const selectAudienceLists = (rows: AudienceSegmentRow[]): List[] =>
  rows
    .filter((s) => {
      const criteria = isJsonObject(s.criteria) ? s.criteria : null;
      if (criteria && typeof criteria.system === "string") {
        return criteria.system.toLowerCase() !== "suppressed";
      }
      return s.name.trim().toLowerCase() !== "suppressed emails";
    })
    .map((s): List => ({
      id: s.id,
      name: s.name,
      count: typeof s.count === "number" ? s.count : 0,
      starred: Boolean(s.starred),
      // Channel-reachability, so the picker can dim a list that can't
      // deliver on the chosen channel. Absent on older responses -> left
      // undefined so the row stays selectable.
      reachableVia: Array.isArray(s.reachableVia)
        ? s.reachableVia.filter(
            (r): r is "email" | "push" => r === "email" || r === "push"
          )
        : undefined,
      reachable: parseReachable(s),
    }));
