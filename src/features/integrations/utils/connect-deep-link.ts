import { connectorFor } from "../data/connectors";
import { MIGRATIONS } from "../data/migrations";
import { appRecipeFor } from "../data/recipes/app-recipes";

/* `/integrations?tab=<migrate|sources>&connect=<id>`: the link vendor app
 * stores and the support page send people to. Apps (Slack, Canva, Figma,
 * Google Lead Ads) open on Sources, where the Apps tab folded on 2026-12-15;
 * an old `tab=apps` link still works, since the tab is only a hint. Reading it
 * is pure; opening the dialog is the page's job. Nothing here starts OAuth:
 * the person still clicks Connect themselves. */

export const CONNECT_PARAM = "connect";

export type ConnectTab = "sources" | "migrate";

export interface ConnectTarget {
  tab: ConnectTab;
  /** The app id, or the Migrate catalog id (`convertkit` for `kit`). */
  id: string;
}

/** The Migrate card for a catalog id or its backend connector id. */
const migrationFor = (id: string) =>
  MIGRATIONS.find((m) => m.id === id || connectorFor(m.id)?.id === id) ?? null;

const inApps = (id: string): ConnectTarget | null =>
  appRecipeFor(id) ? { tab: "sources", id } : null;

const inMigrate = (id: string): ConnectTarget | null => {
  const m = migrationFor(id);
  return m ? { tab: "migrate", id: m.id } : null;
};

/**
 * What `?connect=` asks to open, or null for no id or an id we do not know
 * (ignored quietly). `tab` is a hint: the id is looked up there first, and
 * when `tab` is missing or names a tab without that id, the tab comes from
 * the id itself.
 */
export function readConnectDeepLink(
  params: URLSearchParams
): ConnectTarget | null {
  const id = params.get(CONNECT_PARAM)?.trim().toLowerCase();
  if (!id) return null;
  const tab = params.get("tab");
  if (tab === "migrate") return inMigrate(id) ?? inApps(id);
  return inApps(id) ?? inMigrate(id);
}

/**
 * The query to replace the address with once the dialog is open: `connect`
 * gone, so a reload or Back does not open it again, and `tab` set to where
 * the dialog opened. Everything else is kept. `?`-prefixed.
 */
export function afterConnectDeepLink(
  search: string,
  target: ConnectTarget | null
): string {
  const params = new URLSearchParams(search);
  params.delete(CONNECT_PARAM);
  if (target) params.set("tab", target.tab);
  const rest = params.toString();
  return rest ? `?${rest}` : "";
}
