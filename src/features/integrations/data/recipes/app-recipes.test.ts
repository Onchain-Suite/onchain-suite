import { describe, expect, it } from "vitest";

import {
  APP_GROUPS,
  APP_RECIPES,
  appGroupOf,
  appRecipeFor,
  appsInGroup,
  isConnectable,
  searchApps,
} from "./app-recipes";
import { SOURCES } from "@/integrations/data/sources";

const EM_DASH = String.fromCharCode(0x2014);
const APPS = ["slack", "canva", "figma", "google-lead-ads"];
const STORES = ["shopify", "woocommerce", "zoho-crm"];
const LEAD_CAPTURE = ["meta-lead-ads", "calendly", "wordpress", "acuity"];
const LIVE = [...APPS, ...STORES, ...LEAD_CAPTURE];

describe("app recipes", () => {
  it("has one recipe per id", () => {
    const ids = APP_RECIPES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("is live for exactly the apps and stores the backend serves", () => {
    expect(APP_RECIPES.filter(isConnectable).map((r) => r.id)).toEqual(LIVE);
  });

  it("links only to https pages", () => {
    for (const r of APP_RECIPES) {
      for (const url of [r.docsUrl, r.keyPage?.url]) {
        if (url) expect(new URL(url).protocol).toBe("https:");
      }
    }
  });

  it("never uses an em-dash in any copy", () => {
    expect(JSON.stringify(APP_RECIPES)).not.toContain(EM_DASH);
  });

  it("gives coming-soon cards no connect and no setup steps", () => {
    // None left since WordPress and Acuity went live (2026-12-15); the rule
    // stands for the next one.
    const soon = APP_RECIPES.filter((r) => r.status === "coming-soon");
    for (const r of soon) {
      expect(isConnectable(r)).toBe(false);
      expect(r.steps ?? []).toEqual([]);
      expect(r.gives.length).toBeGreaterThan(0);
    }
  });

  it("explains every live app before anyone connects it", () => {
    for (const id of [...APPS, ...LEAD_CAPTURE]) {
      const r = appRecipeFor(id);
      expect(r?.whoShouldConnect).toBeTruthy();
      expect(r?.whatWeRead.length).toBeGreaterThan(0);
      expect(r?.steps?.length).toBeGreaterThan(0);
    }
  });

  it("files every app under Lead capture, Commerce and CRM, or Apps", () => {
    expect(APP_GROUPS.map((g) => g.label)).toEqual([
      "Lead capture",
      "Commerce and CRM",
      "Apps",
    ]);
    expect(appsInGroup("commerce-crm").map((r) => r.id)).toEqual([
      "shopify",
      "woocommerce",
      "zoho-crm",
    ]);
    expect(appsInGroup("apps").map((r) => r.id)).toEqual([
      "slack",
      "canva",
      "figma",
    ]);
    expect(appsInGroup("lead-capture").map((r) => r.id)).toEqual([
      "google-lead-ads",
      "meta-lead-ads",
      "calendly",
      "wordpress",
      "acuity",
    ]);
    for (const r of APP_RECIPES) {
      expect(APP_GROUPS.map((g) => g.id)).toContain(appGroupOf(r));
    }
  });

  it("keeps only coming-soon cards that bring contacts in", () => {
    for (const r of APP_RECIPES.filter((x) => !isConnectable(x))) {
      expect(appGroupOf(r)).not.toBe("apps");
    }
  });

  it("turns Shopify, WooCommerce and Zoho CRM live in place, same ids", () => {
    for (const [id, domain] of [
      ["shopify", "shopify.com"],
      ["woocommerce", "woocommerce.com"],
      ["zoho-crm", "zoho.com"],
    ]) {
      const r = appRecipeFor(id);
      expect(r?.domain).toBe(domain);
      expect(r && isConnectable(r)).toBe(true);
    }
  });

  it("shares no id with a source, so ?source= and ?connect= never collide", () => {
    const sourceIds = new Set(SOURCES.map((s) => s.id));
    for (const r of APP_RECIPES) expect(sourceIds.has(r.id)).toBe(false);
  });

  it("searches name, what it gives and its category", () => {
    expect(searchApps("slack").map((r) => r.id)).toEqual(["slack"]);
    expect(searchApps("lead capture").map((r) => r.id)).toContain(
      "google-lead-ads"
    );
    expect(searchApps("myspace")).toEqual([]);
    expect(searchApps("  ")).toHaveLength(APP_RECIPES.length);
  });
});
