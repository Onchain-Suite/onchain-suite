import { CONNECT_PARAM } from "./connect-deep-link";
import { OAUTH_RETURN_PARAMS } from "./oauth-return";

/* Which Integrations tab the address asks for. Pure: the page owns the tabs'
 * labels and icons, this owns which ids exist and what an old one means. */

export const INTEGRATIONS_TABS = [
  "sources",
  "events",
  "migrate",
  "channels",
  "webhooks",
  "api",
] as const;

export type IntegrationsTabId = (typeof INTEGRATIONS_TABS)[number];

export const DEFAULT_TAB: IntegrationsTabId = "sources";

export const isIntegrationsTab = (v: string | null): v is IntegrationsTabId =>
  (INTEGRATIONS_TABS as readonly string[]).includes(v ?? "");

/**
 * A tab id that no longer exists, mapped to where its content lives now. The
 * Apps tab folded into Sources on 2026-12-15, and vendor listings and the
 * support page still link to `?tab=apps`.
 */
export const legacyTab = (v: string | null): IntegrationsTabId | null =>
  v === "apps" ? "sources" : null;

/** The tab the address names, an old id mapped forward, or null. */
export const tabFromParam = (v: string | null): IntegrationsTabId | null =>
  isIntegrationsTab(v) ? v : legacyTab(v);

/** Params another hook reads and then strips from the address itself. */
const READ_ELSEWHERE = [CONNECT_PARAM, ...OAUTH_RETURN_PARAMS];

/**
 * The query to replace an old-tab address with (`?tab=apps` becomes
 * `?tab=sources`, everything else kept), `?`-prefixed. Null when the tab is
 * current, or while `connect` or an OAuth return is still in the address:
 * those hooks rewrite it first, and this runs again once they are done, so
 * two rewrites never race and put a consumed param back.
 */
export function legacyTabRedirect(search: string): string | null {
  const params = new URLSearchParams(search);
  const mapped = legacyTab(params.get("tab"));
  if (!mapped) return null;
  if (READ_ELSEWHERE.some((k) => params.has(k))) return null;
  params.set("tab", mapped);
  return `?${params.toString()}`;
}
