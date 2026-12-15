import { describe, expect, it } from "vitest";

import { APP_RECIPES } from "../data/recipes/app-recipes";
import { SOURCE_KINDS, SOURCES } from "../data/sources";
import {
  categoryCount,
  DIRECTORY_CATEGORIES,
  DIRECTORY_TOTAL,
  directorySections,
  entryKey,
  searchDirectory,
} from "./source-directory";

const ids = (s: ReturnType<typeof directorySections>[number]) =>
  s.entries.map((e) => e.item.id);

describe("Sources directory categories", () => {
  it("lists every source kind, then Lead capture, Commerce and CRM, Apps", () => {
    expect(DIRECTORY_CATEGORIES.map((c) => c.label)).toEqual([
      ...SOURCE_KINDS.map((k) => k.label),
      "Lead capture",
      "Commerce and CRM",
      "Apps",
    ]);
  });

  it("counts apps in the rail, and every card exactly once", () => {
    expect(DIRECTORY_TOTAL).toBe(SOURCES.length + APP_RECIPES.length);
    const sum = DIRECTORY_CATEGORIES.reduce(
      (n, c) => n + categoryCount(c.id),
      0
    );
    expect(sum).toBe(DIRECTORY_TOTAL);
    expect(categoryCount("apps")).toBe(3);
    expect(categoryCount("lead-capture")).toBe(5);
    expect(categoryCount("commerce-crm")).toBe(3);
  });

  it("gives every card a unique key", () => {
    const keys = directorySections("", "all").flatMap((s) =>
      s.entries.map(entryKey)
    );
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("directorySections", () => {
  it("shows every category when browsing All, apps last", () => {
    const sections = directorySections("", "all");
    expect(sections.map((s) => s.id).slice(-3)).toEqual([
      "lead-capture",
      "commerce-crm",
      "apps",
    ]);
    const apps = sections[sections.length - 1];
    expect(ids(apps)).toEqual(["slack", "canva", "figma"]);
    expect(apps.entries.every((e) => e.type === "app")).toBe(true);
  });

  it("filters to one category from the rail", () => {
    const [lead] = directorySections("", "lead-capture");
    expect(lead.label).toBe("Lead capture");
    expect(ids(lead)[0]).toBe("google-lead-ads");
    const [pipes] = directorySections("", "pipe");
    expect(pipes.entries.every((e) => e.type === "source")).toBe(true);
  });

  it("holds the commerce and CRM Soon cards", () => {
    const [section] = directorySections("", "commerce-crm");
    expect(section.label).toBe("Commerce and CRM");
    expect(ids(section)).toEqual(["shopify", "woocommerce", "zoho-crm"]);
    expect(searchDirectory("zoho").map(entryKey)).toEqual(["app:zoho-crm"]);
  });

  it("searches sources and apps together", () => {
    const [results] = directorySections("figma", "pipe");
    expect(results.label).toBe("1 source");
    expect(results.entries).toEqual([
      { type: "app", item: expect.objectContaining({ id: "figma" }) },
    ]);
    expect(searchDirectory("google").map(entryKey)).toEqual(
      expect.arrayContaining(["source:sheets", "app:google-lead-ads"])
    );
  });

  it("returns an empty result for a miss, so the page offers Ask for", () => {
    const [results] = directorySections("myspace", "all");
    expect(results.entries).toEqual([]);
    expect(results.label).toBe("0 sources");
  });
});
