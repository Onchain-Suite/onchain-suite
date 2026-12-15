import { describe, expect, it } from "vitest";

import { buildSupportCatalog, SUPPORT_CATALOG } from "./support-catalog";
import { APP_ORIGIN } from "./support-links";
import {
  APP_RECIPES,
  faviconSrc,
  isConnectable,
  MIGRATIONS,
  readConnectDeepLink,
  sourceForParam,
  SOURCES,
  sourceStatus,
} from "@/integrations/catalog";

const TABS = new Set(["sources", "migrate", "apps"]);
const FAVICON = /^https:\/\/icons\.duckduckgo\.com\/ip3\/[a-z0-9.-]+\.ico$/;
const tiles = SUPPORT_CATALOG.flatMap((g) =>
  g.tiles.map((t) => ({ group: g.id, ...t }))
);

describe("support integration catalog", () => {
  it("groups in the order the page shows them, none empty", () => {
    expect(SUPPORT_CATALOG.map((g) => g.id)).toEqual([
      "migrate",
      "identity",
      "chain",
      "product",
      "files",
      "apps",
    ]);
    for (const g of SUPPORT_CATALOG) expect(g.tiles.length).toBeGreaterThan(0);
  });

  it("is derived from the app's catalogs, not a list of its own", () => {
    expect(buildSupportCatalog()).toEqual(SUPPORT_CATALOG);
    const liveSources = SOURCES.filter(
      (s) => sourceStatus(s, undefined, 0) !== "soon"
    );
    const migrations = MIGRATIONS.filter((m) => m.category !== "file");
    const apps = APP_RECIPES.filter(isConnectable);
    expect(tiles).toHaveLength(
      liveSources.length + migrations.length + apps.length
    );
  });

  it("lists the tools people ask about", () => {
    const ids = new Set(tiles.map((t) => t.id));
    for (const id of [
      "substack",
      "beehiiv",
      "convertkit",
      "privy",
      "ga4",
      "contracts",
      "sheets",
      "slack",
      "google-lead-ads",
    ])
      expect(ids.has(id)).toBe(true);
  });

  it("leaves out anything the app shows as coming soon", () => {
    const soonApps = APP_RECIPES.filter((a) => !isConnectable(a));
    expect(soonApps.length).toBeGreaterThan(0);
    for (const a of soonApps)
      expect(tiles.some((t) => t.group === "apps" && t.id === a.id)).toBe(
        false
      );
    for (const s of SOURCES.filter(
      (x) => sourceStatus(x, undefined, 0) === "soon"
    ))
      expect(tiles.some((t) => t.id === s.id)).toBe(false);
  });

  it("has a unique id within every group", () => {
    for (const g of SUPPORT_CATALOG) {
      const ids = g.tiles.map((t) => t.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("links every tile to a state the Integrations page opens", () => {
    for (const t of tiles) {
      const url = new URL(t.href);
      expect(url.origin).toBe(APP_ORIGIN);
      expect(url.pathname).toBe("/integrations");
      const tab = url.searchParams.get("tab") ?? "";
      expect(TABS.has(tab)).toBe(true);

      const connect = url.searchParams.get("connect");
      const source = url.searchParams.get("source");
      if (connect) {
        // The app's own reader opens this id, on this tab.
        expect(readConnectDeepLink(url.searchParams)).toEqual({
          tab,
          id: connect,
        });
      } else if (source) {
        expect(tab).toBe("sources");
        expect(sourceForParam(source)?.id).toBe(t.id);
      } else {
        // No deep link for this id: the tab alone, never a dead dialog.
        expect(sourceForParam(t.id)).toBeNull();
      }
    }
  });

  it("sends each group to its own tab", () => {
    const want: Record<string, string> = {
      migrate: "migrate",
      apps: "apps",
      identity: "sources",
      chain: "sources",
      product: "sources",
      files: "sources",
    };
    for (const t of tiles)
      expect(new URL(t.href).searchParams.get("tab")).toBe(want[t.group]);
  });

  it("draws our own mark only for what we built", () => {
    for (const t of tiles) {
      if (t.ours) expect(t.logo ?? t.favicon).toBeNull();
    }
    const ours = tiles.filter((t) => t.ours).map((t) => t.id);
    expect(ours).toContain("contracts");
    expect(ours).not.toContain("ga4");
  });

  it("gives every vendor tile a picture: a logo file, else its favicon", () => {
    for (const t of tiles) {
      if (t.ours) continue;
      // One picture, never both: a file we hold wins over the favicon.
      expect(Boolean(t.logo) !== Boolean(t.favicon)).toBe(true);
      if (t.favicon) expect(t.favicon).toMatch(FAVICON);
    }
  });

  it("fills the tiles the demo names from the same favicon domains", () => {
    const fav = new Map(tiles.map((t) => [t.id, t.favicon]));
    const want: Record<string, string> = {
      thirdweb: "thirdweb.com",
      clerk: "clerk.com",
      rudderstack: "rudderstack.com",
      spindl: "spindl.xyz",
      make: "make.com",
      n8n: "n8n.io",
      paragraph: "paragraph.com",
      ga4: "google.com",
      dynamic: "fireblocks.com",
      para: "getpara.com",
      cdp: "coinbase.com",
    };
    for (const [id, domain] of Object.entries(want))
      expect(fav.get(id)).toBe(faviconSrc(domain));
  });

  it("uses no em-dash in any tile name", () => {
    const names = tiles.map((t) => t.name).join(" ");
    expect(names.includes(String.fromCharCode(0x2014))).toBe(false);
  });
});
