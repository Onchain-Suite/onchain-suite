import { isJsonObject } from "@/lib/utils";

import type { EventsCatalog, EventsCatalogEntry } from "../contracts";
import type { IndexedContractRow } from "./contract-rows";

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

const plural = (n: number, one: string, many: string) =>
  `${count.format(n)} ${n === 1 ? one : many}`;

/**
 * The Contracts tile from the merged rows (tracked contracts joined to their
 * event indexes). `undefined` while either list is loading, `null` when one
 * failed. Only a real event index counts as indexed: a contract tracked in
 * project settings with no index ("Holders only") is named as tracked, never
 * as indexed, and never makes the tile Live.
 */
export function contractsTile(
  rows: readonly IndexedContractRow[] | null | undefined
): HealthTile {
  const label = "Contracts";
  if (rows === undefined) {
    return {
      label,
      state: "checking",
      headline: "Checking…",
      detail: "Reading your contracts",
    };
  }
  if (rows === null) {
    return {
      label,
      state: "error",
      headline: "Could not check",
      detail: "Your contracts did not load. Try again in a moment",
    };
  }
  if (rows.length === 0) {
    return {
      label,
      state: "none",
      headline: "None indexed",
      detail: "Optional: adds on-chain data to segments and Loops",
    };
  }

  const phases = rows.flatMap((r) => (r.index ? [r.index.phase] : []));
  const running = phases.filter(
    (p) => p === "live" || p === "backfilling" || p === "pending"
  ).length;
  const live = phases.filter((p) => p === "live").length;
  const failed = phases.filter((p) => p === "failed").length;
  const holdersOnly = rows.length - phases.length;
  const holdersNote =
    holdersOnly > 0
      ? `${plural(holdersOnly, "contract", "contracts")} tracked for holders only`
      : null;
  const failedNote = failed > 0 ? `${count.format(failed)} failed` : null;
  const join = (...parts: (string | null)[]) =>
    parts.filter((p): p is string => p !== null).join(". ");

  if (running === 0) {
    if (failed > 0) {
      return {
        label,
        state: "error",
        headline: "0 indexed",
        detail: join(
          `${plural(failed, "index", "indexes")} failed. Retry from its row`,
          holdersNote
        ),
      };
    }
    return {
      label,
      state: "none",
      headline: "0 indexed",
      detail:
        holdersOnly > 0
          ? `${plural(holdersOnly, "contract is", "contracts are")} tracked for holders only. Index events to use them in Loops`
          : "Indexing is stopped. Resume it from its row",
    };
  }
  if (live === 0) {
    return {
      label,
      state: "waiting",
      headline: `${count.format(running)} indexed`,
      detail: join(
        "Reading past blocks, live once caught up",
        failedNote,
        holdersNote
      ),
    };
  }
  return {
    label,
    state: "live",
    headline: `${count.format(running)} indexed`,
    detail: join("Read from the chain as blocks land", failedNote, holdersNote),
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
