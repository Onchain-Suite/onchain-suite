import type { ConnectionSummary } from "../contracts";
import { connectorFor } from "../data/connectors";
import { MIGRATIONS } from "../data/migrations";
import { pushIngestFor } from "../data/push-sources";
import { FALLBACK_IDS, SOURCES } from "../data/sources";
import { VENDOR_LOGOS } from "../data/vendor-logos";
import type {
  DataSource,
  Migration,
  MigrationCategory,
  SourceKind,
  SourceStatus,
} from "../types/sources";

/** How many connectors a category holds. Directories read as a menu unless they
 *  are honest about scale, so the categories carry their own counts. */
export const sourceCount = (kind: SourceKind): number =>
  SOURCES.filter((s) => s.kind === kind).length;

export const sourcesOfKind = (kind: SourceKind): DataSource[] =>
  SOURCES.filter((s) => s.kind === kind);

/** Match on name, alias and what it gives, so someone typing "cdp" or "excel"
 *  finds something. Empty query returns everything. */
export function searchSources(q: string): DataSource[] {
  const t = q.trim().toLowerCase();
  if (!t) return SOURCES;
  return SOURCES.filter((s) =>
    [s.name, ...(s.aka ?? []), s.gives].some((v) => v.toLowerCase().includes(t))
  );
}

/** The two universal fallbacks (inbound webhook + SDK), in order. */
/**
 * The source a `?source=` deep link names, by catalog id or backend connector
 * id (`googlesheets` is the catalog's `sheets`). "Your contracts" opens its
 * own import dialog, not the connect one, so it is never returned.
 */
export const sourceForParam = (param: string): DataSource | null =>
  SOURCES.find(
    (s) =>
      s.id !== "contracts" &&
      (s.id === param || connectorFor(s.id)?.id === param)
  ) ?? null;

export const fallbackSources = (): DataSource[] =>
  FALLBACK_IDS.map((id) => SOURCES.find((s) => s.id === id)).filter(
    (s): s is DataSource => Boolean(s)
  );

export const searchMigrations = (q: string): Migration[] => {
  const t = q.trim().toLowerCase();
  if (!t) return MIGRATIONS;
  return MIGRATIONS.filter((m) =>
    [m.name, ...(m.aka ?? []), m.brings].some((v) =>
      v.toLowerCase().includes(t)
    )
  );
};

export const migrationsOfCategory = (
  category: MigrationCategory
): Migration[] => MIGRATIONS.filter((m) => m.category === category);

/**
 * What a migration card can promise before anything starts. A tool with no
 * importer comes in as a file the person exports, so it never claims that
 * everything comes across: what the export holds is up to the tool.
 */
export type MigrationCoverage = "file" | "partial" | "full";

export function migrationCoverage(
  m: Migration,
  hasImporter: boolean
): MigrationCoverage {
  if (m.category === "file" || !hasImporter) return "file";
  return m.leaves ? "partial" : "full";
}

/** Sources that are real without a connector: the events API and file import. */
const BUILT_IN_ROUTES = new Set(["csv", "sdk"]);

/** Where a source that is a page of the app, not a connection, is done. */
export const SOURCE_PAGE: Record<string, string> = {
  csv: "/audience/import-export",
};

const NO_PUSH_CONNECTED: ReadonlySet<string> = new Set();

/**
 * A source's live status. Contracts are connected once any is indexed;
 * indexer streams once the workspace has a webhook URL for any provider;
 * other push sources once a live-key request has arrived; a
 * backend connector is connected once its credential verifies; a catalog
 * entry with no connector behind it reads as "soon", whatever the catalog
 * hoped, so nothing offers a connect that cannot happen.
 */
export function sourceStatus(
  source: DataSource,
  connections: ConnectionSummary[] | undefined,
  contractCount: number,
  /** Push sources with a saved workspace URL (indexer streams) or a live
   *  request received (everything else that pushes). */
  pushConnected: ReadonlySet<string> = NO_PUSH_CONNECTED
): SourceStatus {
  if (source.id === "contracts") {
    return contractCount > 0 ? "connected" : "available";
  }
  // Pushes to an ingest URL with the sk_ key: nothing saved, so available,
  // until the workspace has its own URL or a live request has arrived.
  if (pushIngestFor(source.id)) {
    return pushConnected.has(source.id) ? "connected" : "available";
  }
  const def = connectorFor(source.id);
  if (def) {
    return connections?.some((c) => c.connector === def.id && c.verified)
      ? "connected"
      : "available";
  }
  return BUILT_IN_ROUTES.has(source.id) ? source.status : "soon";
}

/** A vendor's favicon by domain (DuckDuckGo's icon service, in the CSP). */
export const faviconSrc = (domain: string): string =>
  `https://icons.duckduckgo.com/ip3/${domain}.ico`;

/**
 * Where a vendor tile's image comes from: the vendor's own logo file when
 * DuckDuckGo's favicon for them is unusable, else their favicon by domain,
 * else nothing (the monogram shows). Ours have no domain and make no request.
 */
export function markSrc(
  source: Pick<DataSource, "id" | "domain">
): string | null {
  const logo = VENDOR_LOGOS[source.id];
  if (logo) return logo;
  if (source.domain) return faviconSrc(source.domain);
  return null;
}

/**
 * Whether a connected source still has a dialog worth reopening: a credential
 * connector (settings, sync controls) or a push source (its URL, sample body,
 * last request, and for indexer streams the per-provider URLs and secrets).
 * A connected source with neither has nothing to manage, so its page offers no
 * button.
 */
export const canManageSource = (id: string): boolean =>
  connectorFor(id) !== null || pushIngestFor(id) !== null;
