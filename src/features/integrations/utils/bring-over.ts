import type {
  MigrateCollection,
  MigrateDiscovery,
  MigrateSettings,
} from "../contracts";
import type { BringOverOption, BringOverSpec } from "../types/bring-over";
import { isCustomTarget } from "./migrate-settings";

/* The "Migrate from <tool>" picker's logic. Pure: no React, no network.
 * Storage is passed in so it can be tested without a browser. */

const isCollection = (o: BringOverOption) => o.target.kind === "collections";
const isLocked = (o: BringOverOption) => o.target.kind === "contacts";

/** Options someone can switch on and off (contacts are always on). */
export const toggleable = (spec: BringOverSpec): BringOverOption[] =>
  spec.options.filter((o) => !isLocked(o));

/** What starts picked: everything except unsubscribed contacts, which the
 *  backend also leaves out by default. */
export function defaultPicks(spec: BringOverSpec): string[] {
  return spec.options
    .filter((o) => o.target.kind !== "unsubscribed")
    .map((o) => o.id);
}

/** Picks kept to the spec's ids, with the locked ones always in. */
export function normalizePicks(
  spec: BringOverSpec,
  picks: readonly string[]
): string[] {
  const want = new Set(picks);
  return spec.options
    .filter((o) => isLocked(o) || want.has(o.id))
    .map((o) => o.id);
}

/**
 * Switch one option. A locked option does not move, and the last "where
 * from" option cannot be dropped: with none, nobody would come across.
 */
export function togglePick(
  spec: BringOverSpec,
  picks: readonly string[],
  id: string
): string[] {
  const opt = spec.options.find((o) => o.id === id);
  if (!opt || isLocked(opt)) return normalizePicks(spec, picks);
  const on = picks.includes(id);
  if (on && isCollection(opt)) {
    const left = spec.options.filter(
      (o) => isCollection(o) && o.id !== id && picks.includes(o.id)
    );
    if (left.length === 0) return normalizePicks(spec, picks);
  }
  const next = on ? picks.filter((p) => p !== id) : [...picks, id];
  return normalizePicks(spec, next);
}

/**
 * The Select all box: checked when every option is picked (the always-on
 * contacts count as picked), unchecked when none of the switchable ones are,
 * and in between otherwise. "Soon" items are not options, so never count.
 */
export function selectAllState(
  spec: BringOverSpec,
  picks: readonly string[]
): boolean | "indeterminate" {
  const on = toggleable(spec).filter((o) => picks.includes(o.id)).length;
  if (on === toggleable(spec).length) return true;
  return on === 0 ? false : "indeterminate";
}

/** Select all, or back to the least that still brings someone across. */
export function toggleAll(
  spec: BringOverSpec,
  picks: readonly string[]
): string[] {
  const all = spec.options.map((o) => o.id);
  if (selectAllState(spec, picks) === true) {
    const firstWhere = spec.options.find(isCollection);
    return normalizePicks(spec, firstWhere ? [firstWhere.id] : []);
  }
  return all;
}

function matches(opt: BringOverOption, c: MigrateCollection): boolean {
  if (opt.target.kind !== "collections") return false;
  return (
    (opt.target.kinds?.includes(c.kind) ?? false) ||
    (opt.target.ids?.includes(c.id) ?? false)
  );
}

/**
 * The picks laid over a draft of the settings, against what the source holds:
 * every "where from" option picked is everything; otherwise the collections of
 * the picked kinds. Unsubscribed contacts only where the source can tell them
 * apart; custom fields off skips each `custom:` target. Nothing else changes.
 */
export function applyBringOver(
  settings: MigrateSettings,
  discovery: MigrateDiscovery,
  spec: BringOverSpec,
  picks: readonly string[] | null
): MigrateSettings {
  if (!picks) return settings;
  const on = new Set(normalizePicks(spec, picks));
  const where = spec.options.filter(isCollection);
  const chosen = where.filter((o) => on.has(o.id));
  let next: MigrateSettings = settings;

  if (where.length > 0 && chosen.length < where.length) {
    const ids = discovery.collections
      .filter((c) => chosen.some((o) => matches(o, c)))
      .map((c) => c.id);
    next = { ...next, selection: { mode: "some", collectionIds: ids } };
  } else if (where.length > 0) {
    next = { ...next, selection: { mode: "all", collectionIds: [] } };
  }

  if (spec.options.some((o) => o.target.kind === "unsubscribed")) {
    next = {
      ...next,
      includeUnsubscribed:
        discovery.supports.unsubscribed && on.has("unsubscribed"),
    };
  }

  const fields = spec.options.find((o) => o.target.kind === "fields");
  if (fields && !on.has(fields.id)) {
    next = {
      ...next,
      fieldMap: next.fieldMap.map((m) =>
        isCustomTarget(m.target)
          ? { ...m, target: null, createField: false }
          : m
      ),
    };
  }
  return next;
}

/** Labels of the picked options, in the spec's order, for the chips. */
export const pickedOptions = (
  spec: BringOverSpec,
  picks: readonly string[]
): BringOverOption[] => spec.options.filter((o) => picks.includes(o.id));

/** Where the picks wait while the person is away at the provider's consent
 *  screen: the tab's session storage, per connector. */
export const bringOverKey = (connector: string) =>
  `ocs:migrate-bring-over:${connector}`;

type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** The saved picks for a connector, kept to its spec; null when none. */
export function readPicks(
  store: KeyValueStore | null,
  connector: string,
  spec: BringOverSpec
): string[] | null {
  if (!store) return null;
  try {
    const raw: unknown = JSON.parse(
      store.getItem(bringOverKey(connector)) ?? "null"
    );
    if (!Array.isArray(raw)) return null;
    const ids = raw.filter((v): v is string => typeof v === "string");
    return normalizePicks(spec, ids);
  } catch {
    return null;
  }
}

export function writePicks(
  store: KeyValueStore | null,
  connector: string,
  picks: readonly string[] | null
): void {
  if (!store) return;
  try {
    if (picks) store.setItem(bringOverKey(connector), JSON.stringify(picks));
    else store.removeItem(bringOverKey(connector));
  } catch {
    // Storage full or blocked: the wizard still opens on the defaults.
  }
}

/** The browser's session storage, or null where there is none. */
export function sessionStore(): KeyValueStore | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}
