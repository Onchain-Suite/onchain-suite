import {
  APP_GROUPS,
  APP_RECIPES,
  appsInGroup,
  searchApps,
} from "../data/recipes/app-recipes";
import { SOURCE_KINDS, SOURCES } from "../data/sources";
import type { AppGroup, AppRecipe } from "../types/app-recipe";
import type { DataSource, SourceKind } from "../types/sources";
import { searchSources, sourcesOfKind } from "./sources";

/* The Sources directory as data: the source kinds, then the app groups the
 * Apps tab used to hold (2026-12-15). Pure, so the grouping, counts and
 * search are tested without rendering the directory. */

/** A rail category: a source kind or an app group. */
export type DirectoryCategory = SourceKind | AppGroup;

/** One card in the grid: a source opens its detail page, an app its dialog. */
export type DirectoryEntry =
  { type: "source"; item: DataSource } | { type: "app"; item: AppRecipe };

export interface DirectorySection {
  id: string;
  label: string;
  entries: DirectoryEntry[];
}

export interface DirectoryCategoryMeta {
  id: DirectoryCategory;
  label: string;
}

/** Rail and grid order: every source kind, then lead capture, commerce and
 *  CRM, then apps. */
export const DIRECTORY_CATEGORIES: readonly DirectoryCategoryMeta[] = [
  ...SOURCE_KINDS.map((k) => ({ id: k.id, label: k.label })),
  ...APP_GROUPS,
];

/** Everything the directory lists, for the "All" count. */
export const DIRECTORY_TOTAL = SOURCES.length + APP_RECIPES.length;

const asSource = (item: DataSource): DirectoryEntry => ({
  type: "source",
  item,
});
const asApp = (item: AppRecipe): DirectoryEntry => ({ type: "app", item });

export const isAppGroup = (c: DirectoryCategory): c is AppGroup =>
  APP_GROUPS.some((g) => g.id === c);

/** The cards one category holds, in catalog order. */
export function categoryEntries(c: DirectoryCategory): DirectoryEntry[] {
  return isAppGroup(c)
    ? appsInGroup(c).map(asApp)
    : sourcesOfKind(c).map(asSource);
}

export const categoryCount = (c: DirectoryCategory): number =>
  categoryEntries(c).length;

/** Sources first, then apps, so a search keeps the catalog's order. */
export const searchDirectory = (q: string): DirectoryEntry[] => [
  ...searchSources(q).map(asSource),
  ...searchApps(q).map(asApp),
];

/** A stable React key: a source and an app may one day share an id. */
export const entryKey = (e: DirectoryEntry): string => `${e.type}:${e.item.id}`;

/**
 * What the grid shows: one "N sources" section while searching (it spans
 * every category), else each category in rail order, or only the one picked.
 * Empty categories are left out.
 */
export function directorySections(
  term: string,
  cat: DirectoryCategory | "all"
): DirectorySection[] {
  const t = term.trim();
  if (t) {
    const entries = searchDirectory(t);
    return [
      {
        id: "results",
        label: `${entries.length} ${entries.length === 1 ? "source" : "sources"}`,
        entries,
      },
    ];
  }
  return DIRECTORY_CATEGORIES.filter((c) => cat === "all" || c.id === cat)
    .map((c) => ({ id: c.id, label: c.label, entries: categoryEntries(c.id) }))
    .filter((s) => s.entries.length > 0);
}
