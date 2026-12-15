import { describe, expect, it } from "vitest";

import { MIGRATIONS } from "../data/migrations";
import { SOURCES } from "../data/sources";
import {
  fallbackSources,
  markSrc,
  searchMigrations,
  searchSources,
  sourceCount,
  sourceForParam,
  sourcesOfKind,
  sourceStatus,
} from "./sources";

describe("searchSources", () => {
  it("returns the whole catalog for an empty query", () => {
    expect(searchSources("")).toHaveLength(SOURCES.length);
    expect(searchSources("   ")).toHaveLength(SOURCES.length);
  });

  it("matches on name, alias, and the 'gives' text, case-insensitively", () => {
    // alias: "cdp" -> Segment
    expect(searchSources("cdp").map((s) => s.id)).toContain("segment");
    // alias: "excel" -> CSV upload
    expect(searchSources("EXCEL").map((s) => s.id)).toContain("csv");
    // name
    expect(searchSources("privy").map((s) => s.id)).toEqual(["privy"]);
  });

  it("returns nothing for a tool we do not have", () => {
    expect(searchSources("definitely-not-a-source")).toEqual([]);
  });
});

describe("sourcesOfKind / sourceCount", () => {
  it("agree and partition the catalog", () => {
    const kinds = ["wallet-auth", "chain", "file", "product", "pipe"] as const;
    const total = kinds.reduce((n, k) => n + sourceCount(k), 0);
    expect(total).toBe(SOURCES.length);
    for (const k of kinds) {
      expect(sourcesOfKind(k)).toHaveLength(sourceCount(k));
      expect(sourcesOfKind(k).every((s) => s.kind === k)).toBe(true);
    }
  });
});

describe("fallbackSources", () => {
  it("resolves the inbound webhook and SDK, in order", () => {
    expect(fallbackSources().map((s) => s.id)).toEqual(["webhook-in", "sdk"]);
  });
});

describe("searchMigrations", () => {
  it("returns all migrations for an empty query", () => {
    expect(searchMigrations("").length).toBeGreaterThan(0);
  });

  it("matches on name and what it brings", () => {
    expect(searchMigrations("klaviyo").map((m) => m.id)).toEqual(["klaviyo"]);
    expect(searchMigrations("consent").map((m) => m.id)).toContain("klaviyo");
  });

  // Mirror rebranded to Paragraph: one entry, still found under the old name.
  it("finds Paragraph when someone searches for Mirror", () => {
    expect(searchMigrations("mirror").map((m) => m.id)).toEqual(["paragraph"]);
    expect(MIGRATIONS.filter((m) => /mirror/i.test(m.name))).toEqual([]);
  });
});

describe("sourceStatus", () => {
  const byId = (id: string) => {
    const s = SOURCES.find((x) => x.id === id);
    if (!s) throw new Error(id);
    return s;
  };
  const verified = {
    connector: "privy",
    kind: "source" as const,
    config: {},
    fingerprint: "",
    verified: true,
    verifiedAt: "2026-10-22T00:00:00Z",
    lastError: null,
    updatedAt: "",
  };

  it("reads contracts from the indexed count", () => {
    expect(sourceStatus(byId("contracts"), [], 0)).toBe("available");
    expect(sourceStatus(byId("contracts"), [], 2)).toBe("connected");
  });

  it("is connected only once a connector's credential verifies", () => {
    expect(sourceStatus(byId("privy"), [], 0)).toBe("available");
    expect(sourceStatus(byId("privy"), [verified], 0)).toBe("connected");
    expect(
      sourceStatus(byId("privy"), [{ ...verified, verified: false }], 0)
    ).toBe("available");
  });

  it("reads a push source as connected once it is receiving", () => {
    expect(sourceStatus(byId("zapier"), [], 0)).toBe("available");
    expect(sourceStatus(byId("zapier"), [], 0, new Set(["zapier"]))).toBe(
      "connected"
    );
    expect(sourceStatus(byId("webhook-in"), [], 0, new Set(["zapier"]))).toBe(
      "available"
    );
  });

  it("matches Google Sheets by its backend id", () => {
    expect(
      sourceStatus(
        byId("sheets"),
        [{ ...verified, connector: "googlesheets" }],
        0
      )
    ).toBe("connected");
  });

  it("reads anything with no backend as soon, but keeps the events API and CSV", () => {
    // Every catalog source has a backend now (GA4 and Spindl were the last,
    // 2026-12-10), so the rule is checked on one that does not exist.
    expect(sourceStatus({ ...byId("ga4"), id: "no-backend" }, [], 0)).toBe(
      "soon"
    );
    expect(sourceStatus(byId("ga4"), [], 0)).toBe("available");
    expect(sourceStatus(byId("sdk"), [], 0)).toBe("available");
    expect(sourceStatus(byId("csv"), [], 0)).toBe("available");
  });

  it("offers Clerk, Para and Coinbase CDP as user syncs", () => {
    for (const id of ["clerk", "para", "cdp"]) {
      expect(sourceStatus(byId(id), [], 0), id).toBe("available");
      expect(byId(id)).toMatchObject({
        kind: "wallet-auth",
        freshness: "scheduled",
      });
    }
  });

  // Wallet kits with no user API are not sources: a search for one finds the
  // Our SDK card, which carries their setup.
  it("lists no wallet kit without a user API, and finds Our SDK for them", () => {
    for (const id of ["web3auth", "reown", "magic"]) {
      expect(
        SOURCES.some((s) => s.id === id),
        id
      ).toBe(false);
      expect(
        searchSources(id).map((s) => s.id),
        id
      ).toContain("sdk");
    }
  });

  it("offers every source that pushes to an ingest URL", () => {
    for (const id of [
      "segment",
      "rudderstack",
      "posthog",
      "mixpanel",
      "amplitude",
      "zapier",
      "make",
      "n8n",
      "indexer",
      "webhook-in",
      "spindl",
    ]) {
      expect(sourceStatus(byId(id), [], 0), id).toBe("available");
    }
  });

  it("reads indexer streams as connected once the workspace has a URL", () => {
    const live = new Set(["indexer"]);
    expect(sourceStatus(byId("indexer"), [], 0, live)).toBe("connected");
    expect(sourceStatus(byId("indexer"), [], 0, new Set())).toBe("available");
    // Only the named push source: Segment stays available.
    expect(sourceStatus(byId("segment"), [], 0, live)).toBe("available");
  });
});

describe("markSrc", () => {
  it("prefers the vendor's own logo file over the domain favicon", () => {
    expect(markSrc({ id: "substack", domain: "substack.com" })).toMatch(
      /^https:\/\/substackcdn\.com\//
    );
    expect(markSrc({ id: "mailchimp", domain: "mailchimp.com" })).toBe(
      "https://icons.duckduckgo.com/ip3/mailchimp.com.ico"
    );
    expect(markSrc({ id: "csv" })).toBeNull();
  });

  it("uses the repo's own logo where one exists, then the favicon", () => {
    expect(markSrc({ id: "shopify", domain: "shopify.com" })).toBe(
      "/site/integrations/shopify.svg"
    );
    expect(markSrc({ id: "woocommerce", domain: "woocommerce.com" })).toBe(
      "https://icons.duckduckgo.com/ip3/woocommerce.com.ico"
    );
    expect(markSrc({ id: "zoho-crm", domain: "zoho.com" })).toBe(
      "https://icons.duckduckgo.com/ip3/zoho.com.ico"
    );
  });

  // DuckDuckGo answers these with a generic placeholder (or a white mark that
  // vanishes on a light tile), so each carries its own logo file.
  it("covers every catalog entry that needs one", () => {
    const ids = new Set([...SOURCES, ...MIGRATIONS].map((e) => e.id));
    for (const id of ["substack", "iterable", "ga4", "sheets", "dune"]) {
      expect(ids.has(id)).toBe(true);
      expect(markSrc({ id, domain: "x.com" })).not.toContain("duckduckgo");
    }
  });
});

describe("sourceForParam", () => {
  it("finds a source by catalog or connector id", () => {
    expect(sourceForParam("sheets")?.id).toBe("sheets");
    expect(sourceForParam("googlesheets")?.id).toBe("sheets");
    expect(sourceForParam("ga4")?.id).toBe("ga4");
  });

  it("never opens the connect dialog for contracts or an unknown id", () => {
    expect(sourceForParam("contracts")).toBeNull();
    expect(sourceForParam("nope")).toBeNull();
  });
});
