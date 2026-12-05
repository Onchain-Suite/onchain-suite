import type { List, Segment } from "@/campaigns/types";
import { partitionAudienceSelection } from "@/campaigns/utils/audience";

export interface AudienceIdSplit {
  all: boolean;
  segmentIds: string[];
  profileIds: string[];
  tagNames: string[];
}

export interface AudiencePayload {
  segmentIds: string[];
  profileIds: string[];
  all?: true;
  excludeInternal: boolean;
}

/**
 * Splits the picker selection into the backend's vocabulary. Audience Lists are
 * saved segments too, but they are not in the intelligence `segments` array, so
 * partition drops their ids into profileIds; a list id is a segment id, so they
 * are reclassified. Real contacts stay in profileIds.
 */
export const splitAudienceSelection = (
  selectedAudiences: string[],
  segments: Segment[],
  lists: readonly List[]
): AudienceIdSplit => {
  const { all, segmentIds, profileIds, tagNames } = partitionAudienceSelection(
    selectedAudiences,
    segments
  );
  const listIds = new Set(lists.map((l) => l.id));
  return {
    all,
    segmentIds: Array.from(
      new Set([...segmentIds, ...profileIds.filter((id) => listIds.has(id))])
    ),
    profileIds: profileIds.filter((id) => !listIds.has(id)),
    tagNames,
  };
};

/**
 * Builds the audience payload. Tag selections expand to the tagged contacts'
 * profile ids (the backend contract only knows profiles + segments).
 * `excludeInternal` is always sent, not omitted when false: turning the
 * exclusion back OFF has to reach the server, and an omitted key would leave
 * the stored `true` in place.
 */
export const buildAudiencePayload = (
  split: AudienceIdSplit,
  tagProfileIds: readonly string[],
  excludeInternal: boolean
): AudiencePayload => ({
  segmentIds: split.segmentIds,
  profileIds: Array.from(new Set([...split.profileIds, ...tagProfileIds])),
  ...(split.all ? { all: true as const } : {}),
  excludeInternal,
});
