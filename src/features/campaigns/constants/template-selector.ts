import type { SortMode } from "@/campaigns/types/template-selector";

export const RECENTS_KEY = "onchain.templates.recents.v1";

/** Window events that keep the template list and recents in sync. */
export const TEMPLATES_RECENTS_EVENT = "onchain:templates-recents";
export const TEMPLATES_UPDATED_EVENT = "onchain:templates-updated";

/** Saved templates paginate so the grid stays a fixed height as they grow. */
export const TEMPLATES_PER_PAGE = 6;

export const TEMPLATES_LIST_LIMIT = 50;
export const TEMPLATES_REFETCH_MS = 15000;

/** Email thumbnails are laid out at this design size, then scaled to fit. */
export const THUMB_BASE_WIDTH = 600;
export const THUMB_BASE_HEIGHT = 750;
export const THUMB_INITIAL_SCALE = 0.3;

export const TEMPLATE_GRID_CLASS =
  "grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3";

export interface SortOption {
  value: SortMode;
  label: string;
}

export const SORT_OPTIONS: readonly SortOption[] = [
  { value: "used", label: "Used most recently" },
  { value: "recent", label: "Edited most recently" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A-Z" },
];
