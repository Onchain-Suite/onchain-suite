import type { TemplateItem } from "@/templates";

export type SortMode = "used" | "recent" | "oldest" | "name";
export type TabMode = "library" | "saved";
export type ViewMode = "grid" | "list";
export type ChannelFilter = "email" | "inapp";

/** Template id to last-used epoch ms, persisted in localStorage. */
export type TemplateRecents = Record<string, number>;

export interface TemplateRow {
  raw: TemplateItem;
  id: string;
  title: string;
  updatedAtMs: number;
  date: string;
  preview: string;
}

export interface OpenLibraryPreviewParams {
  title: string;
  html: string;
}

export interface OpenPreviewParams {
  id: string;
  title: string;
}

export interface EnsureHtmlCachedParams {
  id: string;
  raw: unknown;
}

export interface TemplateRenamePayload {
  id: string;
  name: string;
}

/** Per-row handlers; every one is stable so memoized rows skip re-renders. */
export interface TemplateRowActions {
  onSelect: (row: TemplateRow) => void;
  onHover: (row: TemplateRow) => void;
  onPreview: (row: TemplateRow) => void;
  onUse: (row: TemplateRow) => void;
  onEdit: (row: TemplateRow) => void;
  onDuplicate: (row: TemplateRow) => void;
  onRename: (row: TemplateRow) => void;
  onDelete: (row: TemplateRow) => void;
}
