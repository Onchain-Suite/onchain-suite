import { isJsonObject } from "@/lib/utils";

import type { IntelligenceSegmentProfilesResponse } from "../intelligence.service";

/** `{ data: { data: rows } | rows, meta: { totalItems } }` → `{ items, total }`. */
export const normalizeSegmentProfiles = (
  envelope: unknown
): IntelligenceSegmentProfilesResponse => {
  const root = isJsonObject(envelope) ? envelope : {};
  const inner = root.data;
  const rows = Array.isArray(inner)
    ? inner
    : isJsonObject(inner) && Array.isArray(inner.data)
      ? inner.data
      : isJsonObject(inner) && Array.isArray(inner.items)
        ? inner.items
        : [];
  const meta = isJsonObject(root.meta)
    ? root.meta
    : isJsonObject(inner) && isJsonObject(inner.meta)
      ? inner.meta
      : {};
  const totalRaw = meta.totalItems ?? meta.total;
  const pageRaw = meta.page;
  const limitRaw = meta.limit;
  return {
    items: rows.filter(isJsonObject),
    total:
      typeof totalRaw === "number" && Number.isFinite(totalRaw)
        ? totalRaw
        : undefined,
    page: typeof pageRaw === "number" ? pageRaw : undefined,
    limit: typeof limitRaw === "number" ? limitRaw : undefined,
  };
};
