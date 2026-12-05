/**
 * The contacts grid's per-viewer layout: column order, hidden columns and the
 * appearance settings. Saved in the browser (a convenience, not shared state),
 * so everything here tolerates a missing, stale or hand-edited value.
 */

export type GridDensity = "compact" | "comfortable";

export interface ContactsGridSettings {
  density: GridDensity;
  columnLines: boolean;
  rowStripes: boolean;
}

export interface ContactsGridLayout {
  /** Every column id, in display order. */
  order: string[];
  /** Ids of the columns the viewer hid. */
  hidden: string[];
  settings: ContactsGridSettings;
}

export const DEFAULT_GRID_SETTINGS: ContactsGridSettings = {
  density: "compact",
  columnLines: false,
  rowStripes: false,
};

export const CONTACTS_GRID_STORAGE_KEY = "ocs.audience.contacts-grid.v1";

/**
 * The saved order, kept for the columns that still exist, with any column it
 * does not know (a contact field added since) placed after the column it
 * follows in the definition. A removed column simply drops out.
 */
export function reconcileOrder(saved: string[], ids: string[]): string[] {
  const known = new Set(ids);
  const order = saved.filter(
    (id, i) => known.has(id) && saved.indexOf(id) === i
  );
  ids.forEach((id, index) => {
    if (order.includes(id)) return;
    const before = ids
      .slice(0, index)
      .reverse()
      .find((p) => order.includes(p));
    order.splice(before === undefined ? 0 : order.indexOf(before) + 1, 0, id);
  });
  return order;
}

/** Moves `activeId` to where `overId` sits; unknown ids leave it unchanged. */
export function moveColumn(
  order: string[],
  activeId: string,
  overId: string
): string[] {
  const from = order.indexOf(activeId);
  const to = order.indexOf(overId);
  if (from === -1 || to === -1 || from === to) return order;
  const next = [...order];
  next.splice(from, 1);
  next.splice(to, 0, activeId);
  return next;
}

const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === "string");

/** A saved layout, or null when there is none or it does not parse. */
export function parseLayout(raw: string | null): ContactsGridLayout | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!value || typeof value !== "object") return null;
  const { order, hidden, settings } = value as Record<string, unknown>;
  if (!isStringArray(order) || !isStringArray(hidden)) return null;
  const s = (settings ?? {}) as Record<string, unknown>;
  return {
    order,
    hidden,
    settings: {
      density:
        s.density === "comfortable" || s.density === "compact"
          ? s.density
          : DEFAULT_GRID_SETTINGS.density,
      columnLines:
        typeof s.columnLines === "boolean"
          ? s.columnLines
          : DEFAULT_GRID_SETTINGS.columnLines,
      rowStripes:
        typeof s.rowStripes === "boolean"
          ? s.rowStripes
          : DEFAULT_GRID_SETTINGS.rowStripes,
    },
  };
}

/** TanStack's visibility map: hidden ids false, every other column shown. */
export function visibilityOf(hidden: string[]): Record<string, boolean> {
  return Object.fromEntries(hidden.map((id) => [id, false]));
}

/** The ids a visibility map hides, the inverse of `visibilityOf`. */
export function hiddenOf(visibility: Record<string, boolean>): string[] {
  return Object.entries(visibility)
    .filter(([, shown]) => shown === false)
    .map(([id]) => id);
}
