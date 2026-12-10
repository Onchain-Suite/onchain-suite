import { isJsonObject } from "@/lib/utils";

import type { EventsCatalog, EventsCatalogEntry } from "../contracts";

/* Pure rules behind the Events tab: what each health tile says. */

/**
 * What the tile's data says about the source, as a badge can show it.
 * `checking` has no badge: nothing is known yet, so nothing is claimed.
 */
export type HealthState =
  "checking" | "error" | "none" | "waiting" | "test" | "live";

export interface HealthTile {
  label: string;
  state: HealthState;
  /** The one thing to know. */
  headline: string;
  /** What that means, or what to do about it. */
  detail: string;
}

const count = new Intl.NumberFormat("en-US");

/** `null` while the contracts are still loading. */
export function contractsTile(
  contracts: number | null | undefined
): HealthTile {
  const label = "Contracts";
  if (contracts === undefined) {
    return {
      label,
      state: "checking",
      headline: "Checking…",
      detail: "Reading your contracts",
    };
  }
  if (contracts === null) {
    return {
      label,
      state: "error",
      headline: "Could not check",
      detail: "Your contracts did not load. Try again in a moment",
    };
  }
  if (contracts === 0) {
    return {
      label,
      state: "none",
      headline: "None indexed",
      detail: "Optional: adds on-chain data to segments and Loops",
    };
  }
  return {
    label,
    state: "live",
    headline: `${count.format(contracts)} indexed`,
    detail: "Read from the chain as blocks land",
  };
}

/** `undefined` while loading; `null` when the catalog could not be read. */
export function productEventsTile(
  catalog: EventsCatalog | null | undefined
): HealthTile {
  const label = "Product events";
  if (catalog === undefined) {
    return {
      label,
      state: "checking",
      headline: "Checking…",
      detail: "Reading your events",
    };
  }
  if (catalog === null) {
    return {
      label,
      state: "error",
      headline: "Could not check",
      detail: "The event list did not load. Try again in a moment",
    };
  }
  const days = catalog.windowDays || 30;
  // The tab asks for every environment; the tile counts live traffic only,
  // so a developer's test events never read as real ones (backend #1146).
  const live = catalog.events.filter((e) => !e.test);
  const names = live.length;
  if (names === 0) {
    const tests = catalog.events.length;
    return {
      label,
      state: tests > 0 ? "test" : "waiting",
      headline: tests > 0 ? "Only test events" : "None yet",
      detail:
        tests > 0
          ? `${count.format(tests)} sent with a test key, nothing live in the last ${days} days`
          : `Nothing has arrived in the last ${days} days`,
    };
  }
  const total = live.reduce((sum, e) => sum + (e.liveCount ?? e.count), 0);
  return {
    label,
    state: "live",
    headline: `${count.format(names)} ${names === 1 ? "event" : "events"} arriving`,
    detail: `${count.format(total)} in the last ${days} days`,
  };
}

/** "0x1234567890…abcdef" for a table cell; short addresses are left whole. */
export const shortAddress = (address: string): string =>
  address.length > 18
    ? `${address.slice(0, 10)}…${address.slice(-6)}`
    : address;

const num = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v) ? v : 0;

function catalogEntry(e: Record<string, unknown>): EventsCatalogEntry {
  const entry: EventsCatalogEntry = {
    event: typeof e.event === "string" ? e.event : "",
    count: num(e.count),
  };
  if (typeof e.liveCount === "number") entry.liveCount = num(e.liveCount);
  if (typeof e.testCount === "number") entry.testCount = num(e.testCount);
  if (e.test === true) entry.test = true;
  return entry;
}

/** `GET /events/catalog` → typed catalog; nameless rows are dropped. */
export function toEventsCatalog(raw: unknown): EventsCatalog {
  const o = isJsonObject(raw) ? raw : {};
  const events = Array.isArray(o.events) ? o.events : [];
  return {
    events: events
      .map((e) => catalogEntry(isJsonObject(e) ? e : {}))
      .filter((e) => e.event),
    windowDays: num(o.windowDays) || 30,
  };
}
