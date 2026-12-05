import { type AudienceProfile, normalizeTags, profileReach } from "@/audience";
import { REACH_SAMPLE_LIMIT } from "@/campaigns/constants/audience-step";
import type { ReachableCounts } from "@/campaigns/types";

export interface ReachSample {
  email: number;
  push: number;
  /** True when the sample covers the whole audience, so counts are exact. */
  complete: boolean;
  tagReach: Record<string, ReachableCounts>;
}

interface ReachEnvelope {
  items?: AudienceProfile[];
  data?: AudienceProfile[];
  meta?: { totalItems?: number };
}

/**
 * Reachability computed client-side EXACTLY like the Audience section (shared
 * `profileReach`). `/audience/overview` under-counts imported contacts, so the
 * campaign's "Everyone" count carries the same computation to match the
 * Audience tile. Per-tag counts exist because /audience/tags returns no count.
 */
export const summarizeReach = (res: unknown): ReachSample => {
  const obj = res as ReachEnvelope;
  const items: AudienceProfile[] = Array.isArray(res)
    ? (res as AudienceProfile[])
    : (obj.items ?? obj.data ?? []);
  const metaTotal =
    !Array.isArray(res) && typeof obj.meta?.totalItems === "number"
      ? obj.meta.totalItems
      : undefined;
  const complete =
    items.length < REACH_SAMPLE_LIMIT ||
    (typeof metaTotal === "number" && metaTotal <= items.length);
  let email = 0;
  let push = 0;
  const tagReach: Record<string, ReachableCounts> = {};
  for (const p of items) {
    const r = profileReach(p);
    if (r.email) email += 1;
    if (r.push) push += 1;
    for (const name of normalizeTags(p.tags)) {
      const cur = tagReach[name] ?? { email: 0, push: 0 };
      if (r.email) cur.email += 1;
      if (r.push) cur.push += 1;
      tagReach[name] = cur;
    }
  }
  return { email, push, complete, tagReach };
};
