"use client";

import { useMemo } from "react";

import type { ContactOption } from "@/campaigns/components/campaign-form/audience-selector";
import type { List, ReachableCounts, Segment } from "@/campaigns/types";
import { reachChannelCount } from "@/campaigns/utils/audience";

export interface UseAudienceStepOptionsParams {
  segments: Segment[];
  lists: List[];
  tags: List[];
  contacts: ContactOption[];
  isWalletChannel: boolean;
  computedTagReach: Record<string, ReachableCounts> | null;
}

/**
 * Channel-adjusted counts, computed once and shared by the picker rows AND the
 * instant local estimate so the headline and every row always agree. The tags
 * API historically returns NO count, so summing a raw `tag.count` made a
 * selected tag contribute 0 (the "0 recipients" bug): fall back through the
 * server reach count, then the sampled per-tag reach count, then the raw count.
 */
export function useAudienceStepOptions({
  segments,
  lists,
  tags,
  contacts,
  isWalletChannel,
  computedTagReach,
}: UseAudienceStepOptionsParams) {
  // Contacts double as count-1 "lists" for the local recipient estimate and for
  // resolving selected ids into profileIds at sync time.
  const contactsAsLists = useMemo<List[]>(
    () =>
      contacts.map((c) => ({
        id: c.id,
        name: c.name,
        count: 1,
        starred: false,
      })),
    [contacts]
  );
  const segmentsWithReach = useMemo<Segment[]>(
    () =>
      segments.map((s) => ({
        ...s,
        count: reachChannelCount(s.reachable, isWalletChannel) ?? s.count,
      })),
    [segments, isWalletChannel]
  );
  const listsWithReach = useMemo<List[]>(
    () =>
      lists.map((l) => ({
        ...l,
        count: reachChannelCount(l.reachable, isWalletChannel) ?? l.count,
      })),
    [lists, isWalletChannel]
  );
  const tagsWithReach = useMemo<List[]>(
    () =>
      tags.map((t) => ({
        ...t,
        count:
          reachChannelCount(t.reachable, isWalletChannel) ??
          reachChannelCount(computedTagReach?.[t.name], isWalletChannel) ??
          t.count,
      })),
    [tags, isWalletChannel, computedTagReach]
  );
  const profileOptions = useMemo<List[]>(
    () => [...listsWithReach, ...contactsAsLists],
    [listsWithReach, contactsAsLists]
  );
  return { segmentsWithReach, listsWithReach, tagsWithReach, profileOptions };
}
