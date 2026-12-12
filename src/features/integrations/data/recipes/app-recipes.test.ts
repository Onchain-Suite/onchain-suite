import { describe, expect, it } from "vitest";

import {
  APP_CATEGORIES,
  APP_RECIPES,
  appRecipeFor,
  isConnectable,
} from "./app-recipes";

const EM_DASH = String.fromCharCode(0x2014);
const LIVE = ["slack", "canva", "figma", "google-lead-ads"];

describe("app recipes", () => {
  it("has one recipe per id", () => {
    const ids = APP_RECIPES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("is live for exactly the four apps the backend serves", () => {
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
    const soon = APP_RECIPES.filter((r) => r.status === "coming-soon");
    expect(soon.length).toBeGreaterThan(0);
    for (const r of soon) {
      expect(isConnectable(r)).toBe(false);
      expect(r.steps ?? []).toEqual([]);
      expect(r.gives.length).toBeGreaterThan(0);
    }
  });

  it("explains every live app before anyone connects it", () => {
    for (const id of LIVE) {
      const r = appRecipeFor(id);
      expect(r?.whoShouldConnect).toBeTruthy();
      expect(r?.whatWeRead.length).toBeGreaterThan(0);
      expect(r?.steps?.length).toBeGreaterThan(0);
    }
  });

  it("files every recipe under a category the rail shows", () => {
    for (const r of APP_RECIPES) expect(APP_CATEGORIES).toContain(r.category);
  });
});
