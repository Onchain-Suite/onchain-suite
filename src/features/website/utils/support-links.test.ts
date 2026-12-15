import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { fitBox, integrationUrl, orbitLayout } from "./support-links";
import { faviconSrc, VENDOR_LOGOS } from "@/integrations/catalog";
import {
  HELP_CHANNELS,
  SUPPORT_FAQ,
  SUPPORT_HERO,
} from "@/website/data/support-copy";
import {
  faviconFor,
  logoFor,
  LOGOS,
  ORBIT_INNER,
  ORBIT_LABEL,
  ORBIT_OUTER,
} from "@/website/data/support-integrations";

const PUBLIC = path.resolve(__dirname, "../../../../public");

describe("integrationUrl", () => {
  it("opens the right Integrations tab with the id to open", () => {
    expect(integrationUrl("migrate", { param: "connect", id: "hubspot" })).toBe(
      "https://app.onchainsuite.com/integrations?tab=migrate&connect=hubspot"
    );
    expect(integrationUrl("sources", { param: "source", id: "ga4" })).toBe(
      "https://app.onchainsuite.com/integrations?tab=sources&source=ga4"
    );
  });

  it("opens just the tab when there is nothing to open", () => {
    expect(integrationUrl("sources", null)).toBe(
      "https://app.onchainsuite.com/integrations?tab=sources"
    );
  });

  it("encodes an id rather than letting it break the query", () => {
    expect(integrationUrl("apps", { param: "connect", id: "a&b=c" })).toBe(
      "https://app.onchainsuite.com/integrations?tab=apps&connect=a%26b%3Dc"
    );
  });
});

describe("orbitLayout", () => {
  const box = { width: 1000, height: 600, rx: 0.8, ry: 0.7 };

  it("returns nothing for a non-positive or fractional count", () => {
    expect(orbitLayout(0, box)).toEqual([]);
    expect(orbitLayout(-2, box)).toEqual([]);
    expect(orbitLayout(2.5, box)).toEqual([]);
  });

  it("places nodes on the ellipse, inside the box", () => {
    const nodes = orbitLayout(8, box);
    expect(nodes).toHaveLength(8);
    for (const n of nodes) {
      const ex = (n.x - 500) / (0.8 * 500);
      const ey = (n.y - 300) / (0.7 * 300);
      expect(ex * ex + ey * ey).toBeCloseTo(1, 2);
      expect(n.left).toBeGreaterThanOrEqual(0);
      expect(n.left).toBeLessThanOrEqual(100);
      expect(n.top).toBeGreaterThanOrEqual(0);
      expect(n.top).toBeLessThanOrEqual(100);
    }
  });

  it("starts the first node at startDeg (0 = right)", () => {
    const [first] = orbitLayout(4, { ...box, startDeg: 0 });
    expect(first.x).toBe(900);
    expect(first.y).toBe(300);
    expect(first.left).toBe(90);
    expect(first.top).toBe(50);
  });

  it("draws every spoke from its node to the centre", () => {
    for (const n of orbitLayout(6, box)) {
      expect(n.d.startsWith(`M${n.x} ${n.y} Q`)).toBe(true);
      expect(n.d.endsWith(" 500 300")).toBe(true);
    }
  });
});

describe("fitBox", () => {
  it("fits a square logo to the box", () => {
    expect(fitBox({ width: 128, height: 128 }, 40)).toEqual({
      width: 40,
      height: 40,
    });
  });

  it("keeps a tall logo's proportions", () => {
    expect(fitBox({ width: 85, height: 128 }, 40)).toEqual({
      width: 27,
      height: 40,
    });
  });

  it("falls back to the box for a degenerate size", () => {
    expect(fitBox({ width: 0, height: 10 }, 32)).toEqual({
      width: 32,
      height: 32,
    });
  });
});

describe("support copy", () => {
  it("points local logos at files that exist in /public", () => {
    for (const logo of Object.values(LOGOS)) {
      if (logo.src.startsWith("/")) {
        expect(existsSync(path.join(PUBLIC, logo.src))).toBe(true);
      }
    }
  });

  it("loads remote logos only from our Cloudinary or the app's logo map", () => {
    const vendorFiles = new Set(Object.values(VENDOR_LOGOS));
    for (const logo of Object.values(LOGOS)) {
      if (logo.src.startsWith("/")) continue;
      const ours = logo.src.startsWith(
        "https://res.cloudinary.com/dwnkqkx8q/image/upload/"
      );
      expect(ours || vendorFiles.has(logo.src)).toBe(true);
      // Only Cloudinary is an image-optimizer origin (next.config).
      expect(Boolean(logo.unoptimized)).toBe(!ours);
    }
  });

  it("puts every hero logo on exactly one ring, each with a picture", () => {
    const ring = [...ORBIT_OUTER, ...ORBIT_INNER];
    expect(new Set(ring.map((o) => o.name)).size).toBe(ring.length);
    for (const o of ring)
      expect(logoFor(o.id) ?? faviconFor(o.id)).not.toBeNull();
    // The pulse order in support-orbit.tsx has one slot per spoke.
    expect(ring).toHaveLength(12);
  });

  it("shows GA4 with Google's G (google.com favicon), as the demo does", () => {
    expect(logoFor("ga4")).toBeNull();
    expect(faviconFor("ga4", "analytics.google.com")).toBe(
      faviconSrc("google.com")
    );
  });

  it("names every hero logo in the text equivalent", () => {
    for (const o of [...ORBIT_OUTER, ...ORBIT_INNER])
      expect(ORBIT_LABEL).toContain(o.name);
  });

  it("uses no em-dash anywhere in the copy", () => {
    const text = JSON.stringify({
      SUPPORT_HERO,
      HELP_CHANNELS,
      SUPPORT_FAQ,
      ORBIT_OUTER,
      ORBIT_INNER,
      ORBIT_LABEL,
    });
    expect(text.includes(String.fromCharCode(0x2014))).toBe(false);
  });
});
