import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { fitBox, integrationConnectUrl, orbitLayout } from "./support-links";
import {
  HELP_CHANNELS,
  SUPPORT_FAQ,
  SUPPORT_HERO,
} from "@/website/data/support-copy";
import {
  LOGOS,
  ORBIT_INNER,
  ORBIT_OUTER,
  SUPPORT_INTEGRATIONS,
} from "@/website/data/support-integrations";

const PUBLIC = path.resolve(__dirname, "../../../../public");

describe("integrationConnectUrl", () => {
  it("opens the right Integrations tab with the connect id", () => {
    expect(integrationConnectUrl("migrate", "hubspot")).toBe(
      "https://app.onchainsuite.com/integrations?tab=migrate&connect=hubspot"
    );
    expect(integrationConnectUrl("apps", "google-lead-ads")).toBe(
      "https://app.onchainsuite.com/integrations?tab=apps&connect=google-lead-ads"
    );
  });

  it("encodes an id rather than letting it break the query", () => {
    expect(integrationConnectUrl("apps", "a&b=c")).toBe(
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
  it("has a unique id per integration tile", () => {
    const ids = SUPPORT_INTEGRATIONS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("points local logos at files that exist in /public", () => {
    for (const logo of Object.values(LOGOS)) {
      if (logo.src.startsWith("/")) {
        expect(existsSync(path.join(PUBLIC, logo.src))).toBe(true);
      }
    }
  });

  it("loads remote logos only from the company's Cloudinary folder", () => {
    for (const logo of Object.values(LOGOS)) {
      if (logo.src.startsWith("/")) continue;
      expect(
        logo.src.startsWith(
          "https://res.cloudinary.com/dwnkqkx8q/image/upload/"
        )
      ).toBe(true);
    }
  });

  it("puts every hero logo on exactly one ring", () => {
    const names = [...ORBIT_OUTER, ...ORBIT_INNER].map((o) => o.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("uses no em-dash anywhere in the copy", () => {
    const text = JSON.stringify({
      SUPPORT_HERO,
      HELP_CHANNELS,
      SUPPORT_INTEGRATIONS,
      SUPPORT_FAQ,
      ORBIT_OUTER,
      ORBIT_INNER,
    });
    expect(text.includes(String.fromCharCode(0x2014))).toBe(false);
  });
});
