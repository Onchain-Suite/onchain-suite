import { extractEmailContent, isJsonObject } from "@/lib/utils";

import { TEMPLATES_PER_PAGE } from "@/campaigns/constants/template-selector";
import type {
  SortMode,
  TemplateRecents,
  TemplateRow,
} from "@/campaigns/types/template-selector";
import type { TemplateItem } from "@/templates";

export function extractTemplateName(raw: unknown): string {
  const obj = isJsonObject(raw) ? raw : {};
  const name = obj.name ?? obj.title ?? "Untitled";
  return typeof name === "string" && name.trim().length > 0
    ? name.trim()
    : "Untitled";
}

function updatedAtString(raw: unknown): string | null {
  const obj = isJsonObject(raw) ? raw : {};
  const updatedAt = obj.updatedAt ?? obj.createdAt ?? null;
  if (typeof updatedAt !== "string" || updatedAt.trim().length === 0) {
    return null;
  }
  return updatedAt;
}

export function extractUpdatedAtMs(raw: unknown): number {
  const updatedAt = updatedAtString(raw);
  if (updatedAt === null) return 0;
  const ms = new Date(updatedAt).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

export function formatTemplateDate(raw: unknown): string {
  const updatedAt = updatedAtString(raw);
  if (updatedAt === null) return "Saved";
  const dt = new Date(updatedAt);
  if (Number.isNaN(dt.getTime())) return "Saved";
  return dt.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function extractHtmlFromTemplate(raw: unknown): string {
  return extractEmailContent(raw).html ?? "";
}

function toRow(t: TemplateItem): TemplateRow {
  return {
    raw: t,
    id: t.id,
    title: extractTemplateName(t),
    updatedAtMs: extractUpdatedAtMs(t),
    date: formatTemplateDate(t),
    preview: extractEmailContent(t).previewUrl ?? "",
  };
}

/** Maps API items to rows and orders them by the chosen sort mode. */
export function buildTemplateRows(
  items: unknown,
  sortMode: SortMode,
  recents: TemplateRecents
): TemplateRow[] {
  if (!Array.isArray(items)) return [];

  const mapped = (items as TemplateItem[])
    .filter((t): t is TemplateItem => Boolean(t && typeof t.id === "string"))
    .map(toRow)
    .filter((t) => t.id.trim().length > 0);

  if (sortMode === "used") {
    const byId = new Map(mapped.map((t) => [t.id, t]));
    const usedSorted = Object.entries(recents)
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => byId.get(id))
      .filter((t): t is TemplateRow => Boolean(t));
    const remaining = mapped
      .filter((t) => !recents[t.id])
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return [...usedSorted, ...remaining];
  }
  if (sortMode === "name") {
    return mapped.sort((a, b) => a.title.localeCompare(b.title));
  }
  if (sortMode === "oldest") {
    return mapped.sort((a, b) => a.updatedAtMs - b.updatedAtMs);
  }
  return mapped.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
}

export function totalPages(count: number): number {
  return Math.max(1, Math.ceil(count / TEMPLATES_PER_PAGE));
}

export function pageSlice<T>(rows: readonly T[], page: number): T[] {
  return rows.slice((page - 1) * TEMPLATES_PER_PAGE, page * TEMPLATES_PER_PAGE);
}
