import {
  APP_RECIPES,
  type DataSource,
  isConnectable,
  MIGRATIONS,
  readConnectDeepLink,
  sourceForParam,
  type SourceKind,
  SOURCES,
  sourceStatus,
} from "@/integrations/catalog";
import {
  type BrandLogo,
  faviconFor,
  logoFor,
} from "@/website/data/support-integrations";
import {
  type IntegrationOpen,
  type IntegrationTab,
  integrationUrl,
} from "@/website/utils/support-links";

/**
 * The /support integration grid, derived from the app's own catalogs (Sources,
 * Migrate, Apps) so the page lists what the app lists and cannot drift from
 * it. Only what someone can connect today: a source the app shows as "soon",
 * an app that is coming soon and the plain CSV migration (it is the CSV
 * source) are left out. Pure: no React, no network.
 */

export type SupportGroupId =
  "migrate" | "identity" | "chain" | "product" | "files" | "apps";

export interface SupportTile {
  /** Catalog id, unique within its group. */
  id: string;
  name: string;
  /** Where the tile goes in the app: see integrationUrl. */
  href: string;
  /** A logo file we hold for the brand, when there is one. */
  logo: BrandLogo | null;
  /** Otherwise the vendor's favicon by domain; null for a monogram. */
  favicon: string | null;
  /** Built by us (no vendor): drawn with our own mark. */
  ours: boolean;
}

/** A catalog entry, as every catalog spells it. */
interface CatalogEntry {
  id: string;
  name: string;
  domain?: string;
}

export interface SupportGroup {
  id: SupportGroupId;
  label: string;
  tiles: SupportTile[];
}

/** A Sources tile groups by the catalog's kind. */
const SOURCE_GROUP: Record<SourceKind, SupportGroupId> = {
  "wallet-auth": "identity",
  chain: "chain",
  product: "product",
  file: "files",
  pipe: "files",
};

const GROUP_LABEL: Record<SupportGroupId, string> = {
  migrate: "Migrate from another tool",
  identity: "Wallets and identity",
  chain: "On-chain data",
  product: "Product analytics",
  files: "Files, sheets and pipes",
  apps: "Apps",
};

const GROUP_ORDER: readonly SupportGroupId[] = [
  "migrate",
  "identity",
  "chain",
  "product",
  "files",
  "apps",
];

/** `connect=<id>` when the app's deep link opens that id on `tab`. */
const connectOpen = (
  tab: "migrate" | "apps",
  id: string
): IntegrationOpen | null => {
  const target = readConnectDeepLink(new URLSearchParams({ tab, connect: id }));
  return target?.tab === tab && target.id === id
    ? { param: "connect", id }
    : null;
};

/** `source=<id>` when the Sources tab opens that id's connect dialog. */
const sourceOpen = (id: string): IntegrationOpen | null =>
  sourceForParam(id) ? { param: "source", id } : null;

/**
 * One tile. Its picture, in order of preference: a logo file we hold, the
 * vendor's favicon by domain, our own mark (built by us, so no domain), or a
 * monogram.
 */
const tile = (
  entry: CatalogEntry,
  tab: IntegrationTab,
  open: IntegrationOpen | null
): SupportTile => {
  const ours = !entry.domain;
  const logo = ours ? null : logoFor(entry.id);
  return {
    id: entry.id,
    name: entry.name,
    href: integrationUrl(tab, open),
    logo,
    favicon: ours || logo ? null : faviconFor(entry.id, entry.domain),
    ours,
  };
};

/** Shown in the app as connectable for a workspace with nothing connected. */
const isLiveSource = (s: DataSource): boolean =>
  sourceStatus(s, undefined, 0) !== "soon";

export function buildSupportCatalog(): SupportGroup[] {
  const byGroup = new Map<SupportGroupId, SupportTile[]>(
    GROUP_ORDER.map((g) => [g, []])
  );
  const add = (g: SupportGroupId, t: SupportTile) => byGroup.get(g)?.push(t);

  for (const m of MIGRATIONS) {
    if (m.category === "file") continue;
    add("migrate", tile(m, "migrate", connectOpen("migrate", m.id)));
  }
  for (const s of SOURCES) {
    if (!isLiveSource(s)) continue;
    add(SOURCE_GROUP[s.kind], tile(s, "sources", sourceOpen(s.id)));
  }
  for (const a of APP_RECIPES) {
    if (!isConnectable(a)) continue;
    add("apps", tile(a, "apps", connectOpen("apps", a.id)));
  }

  return GROUP_ORDER.map((id) => ({
    id,
    label: GROUP_LABEL[id],
    tiles: byGroup.get(id) ?? [],
  })).filter((g) => g.tiles.length > 0);
}

/** Built once per server: the catalogs are static data. */
export const SUPPORT_CATALOG: readonly SupportGroup[] = buildSupportCatalog();
