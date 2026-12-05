import { formatCount, MISSING } from "@/utils/number-format";

import type { AudienceProfile } from "@/audience/audience.service";
import {
  TAG_COUNT_FIELDS,
  TAG_UPDATED_FIELDS,
} from "@/audience/constants/audience-tags";
import type { AudienceTag } from "@/audience/contracts";
import type { TagMeta } from "@/audience/types/audience-tags";

/** Pull a total-count out of a listProfiles response's meta, if present. */
export function totalFromMeta(res: unknown): number | null {
  if (!res || typeof res !== "object" || Array.isArray(res)) return null;
  const { meta } = res as { meta?: unknown };
  if (!meta || typeof meta !== "object") return null;
  const m = meta as Record<string, unknown>;
  const raw = m.totalItems ?? m.total ?? m.count;
  const n = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function readNumberField(
  obj: Record<string, unknown>,
  fields: readonly string[]
): number | null {
  for (const f of fields) {
    const v = obj[f];
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (
      typeof v === "string" &&
      v.trim() !== "" &&
      Number.isFinite(Number(v))
    ) {
      return Number(v);
    }
  }
  return null;
}

export function readStringField(
  obj: Record<string, unknown>,
  fields: readonly string[]
): string | undefined {
  for (const f of fields) {
    const v = obj[f];
    if (typeof v === "string" && v) return v;
  }
  return undefined;
}

/** Human-readable "updated" label: relative when recent, a date when older. */
export function formatUpdated(iso?: string, now = Date.now()): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const diff = now - d.getTime();
  const MIN = 60_000;
  const HR = 3_600_000;
  const DAY = 86_400_000;
  if (diff >= 0 && diff < MIN) return "just now";
  if (diff >= 0 && diff < HR) {
    const m = Math.floor(diff / MIN);
    return `${m} min${m === 1 ? "" : "s"} ago`;
  }
  if (diff >= 0 && diff < DAY) {
    const h = Math.floor(diff / HR);
    return `${h} hour${h === 1 ? "" : "s"} ago`;
  }
  if (diff >= 0 && diff < 7 * DAY) {
    const dd = Math.floor(diff / DAY);
    return `${dd} day${dd === 1 ? "" : "s"} ago`;
  }
  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Tag name to stable id, for rename/delete (which target the id). */
export function buildTagIdByName(
  tags: readonly AudienceTag[]
): Map<string, string> {
  const map = new Map<string, string>();
  for (const t of tags) {
    if (typeof t.id === "string" && t.id && typeof t.name === "string") {
      map.set(t.name, t.id);
    }
  }
  return map;
}

/** Contact count + last-updated time carried on each tag object (when present). */
export function buildTagMetaByName(
  tags: readonly AudienceTag[]
): Map<string, TagMeta> {
  const map = new Map<string, TagMeta>();
  for (const t of tags) {
    if (typeof t.name !== "string") continue;
    const obj = t as Record<string, unknown>;
    map.set(t.name, {
      count: readNumberField(obj, TAG_COUNT_FIELDS),
      updatedAt: readStringField(obj, TAG_UPDATED_FIELDS),
    });
  }
  return map;
}

/**
 * The count cell: the tag object's count wins, then the per-tag fallback;
 * unknown renders "-" (never 0), and "…" while either source is loading.
 */
export function tagCountLabel(
  objectCount: number | null | undefined,
  fallbackCount: number | null | undefined,
  loading: boolean
): string {
  const count = typeof objectCount === "number" ? objectCount : fallbackCount;
  if (typeof count === "number") return formatCount(count);
  return loading ? "…" : MISSING;
}

/** The "Updated" cell: a formatted label, "…" while loading, else "-". */
export function tagUpdatedLabel(
  formatted: string | null,
  loading: boolean
): string {
  if (formatted) return formatted;
  return loading ? "…" : MISSING;
}

interface TagMembersPageShape {
  items?: AudienceProfile[];
  data?: AudienceProfile[];
  meta?: { totalItems?: number; totalPages?: number };
}

export interface TagMembersPage {
  items: AudienceProfile[];
  total: number;
  totalPages: number;
}

/** Normalise a `listProfiles` response (array, `{ items }` or `{ data }`). */
export function parseTagMembersPage(res: unknown): TagMembersPage {
  const obj = (res && !Array.isArray(res) ? res : {}) as TagMembersPageShape;
  const items = Array.isArray(res)
    ? (res as AudienceProfile[])
    : (obj.items ?? obj.data ?? []);
  return {
    items,
    total: obj.meta?.totalItems ?? items.length,
    totalPages: obj.meta?.totalPages ?? 1,
  };
}
