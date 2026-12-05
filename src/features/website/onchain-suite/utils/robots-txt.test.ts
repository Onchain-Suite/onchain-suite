import { describe, expect, it } from "vitest";

import { buildRobotsTxt } from "@/features/website/onchain-suite/utils/robots-txt";

describe("robots.txt", () => {
  const txt = buildRobotsTxt("https://www.onchainsuite.com");
  const lines = txt.split("\n");

  it("keeps the rules the MetadataRoute version served", () => {
    expect(lines[0]).toBe("User-Agent: *");
    expect(lines).toContain("Allow: /");
    expect(lines).toContain("Disallow: /api/");
    expect(lines).toContain("Disallow: /admin/");
    expect(lines).toContain(
      "Sitemap: https://www.onchainsuite.com/sitemap.xml"
    );
  });

  it("puts the Content-Signal line in the User-Agent: * group", () => {
    const signal = lines.indexOf("Content-Signal: search=yes, ai-input=yes");
    expect(signal).toBeGreaterThan(0);
    expect(lines.slice(0, signal).every((l) => l !== "")).toBe(true);
  });

  it("never blocks the app routes that rely on the noindex header", () => {
    for (const path of ["/dashboard", "/automations", "/auth/", "/f/"]) {
      expect(txt).not.toContain(`Disallow: ${path}`);
    }
  });
});
