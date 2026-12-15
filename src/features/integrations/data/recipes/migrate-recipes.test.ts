import { describe, expect, it } from "vitest";

import { MIGRATION_CONNECTORS } from "../migration-connectors";
import { OAUTH_PROVIDER_COPY } from "../oauth-providers";
import { MIGRATE_RECIPES, migrateRecipeFor } from "./migrate-recipes";

const EM_DASH = String.fromCharCode(0x2014);

const urlsOf = (r: (typeof MIGRATE_RECIPES)[number]) =>
  [r.keyPage?.url, r.docsUrl].filter((u): u is string => Boolean(u));

describe("migrate recipes", () => {
  it("covers every migrate connector, once each", () => {
    const ids = MIGRATE_RECIPES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const def of MIGRATION_CONNECTORS) {
      const recipe = migrateRecipeFor(def.id);
      expect(recipe, def.id).not.toBeNull();
      expect(recipe?.name).toBe(def.label);
      expect(recipe?.category).toBe("migrate");
    }
    expect(MIGRATE_RECIPES).toHaveLength(14);
  });

  it("only links to https pages", () => {
    for (const r of MIGRATE_RECIPES) {
      for (const u of urlsOf(r)) {
        expect(new URL(u).protocol, `${r.id}: ${u}`).toBe("https:");
      }
    }
  });

  it("has no em-dash anywhere", () => {
    expect(JSON.stringify(MIGRATE_RECIPES)).not.toContain(EM_DASH);
    expect(JSON.stringify(OAUTH_PROVIDER_COPY)).not.toContain(EM_DASH);
  });

  it("never writes to a source", () => {
    for (const r of MIGRATE_RECIPES) {
      expect(r.whatWeWrite, r.id).toEqual([]);
      expect(r.whatWeRead.length, r.id).toBeGreaterThan(0);
    }
  });

  it("gives OAuth with a key fallback to the five that can do both", () => {
    const both = MIGRATE_RECIPES.filter((r) => r.fallbackMode === "guided-key")
      .map((r) => r.id)
      .sort();
    expect(both).toEqual(["attio", "beehiiv", "kit", "klaviyo", "mailchimp"]);
    for (const id of both) {
      expect(migrateRecipeFor(id)?.mode).toBe("oauth");
      const def = MIGRATION_CONNECTORS.find((d) => d.id === id);
      expect(def?.connect, id).toBe("oauth");
      expect(def?.fields.length, id).toBeGreaterThan(0);
    }
  });

  it("guides every key with a link and two to four steps", () => {
    const keyed = MIGRATE_RECIPES.filter(
      (r) => r.mode === "guided-key" || r.fallbackMode === "guided-key"
    );
    expect(keyed.length).toBe(10);
    for (const r of keyed) {
      expect(r.keyPage?.url, r.id).toBeTruthy();
      expect(r.steps?.length ?? 0, r.id).toBeGreaterThanOrEqual(2);
      expect(r.steps?.length ?? 0, r.id).toBeLessThanOrEqual(4);
    }
  });

  it("names the read-only permissions where the vendor has scopes", () => {
    expect(migrateRecipeFor("braze")?.permissions).toEqual([
      "segments.list",
      "users.export.segment",
    ]);
    expect(migrateRecipeFor("klaviyo")?.permissions?.[0]).toMatch(/Read-Only/);
  });

  it("says Salesforce brings contacts only, as the backend reads", () => {
    expect(migrateRecipeFor("salesforce")?.whatWeRead).toEqual(["Contacts"]);
    expect(OAUTH_PROVIDER_COPY.salesforce.reads).toBe("Contacts.");
  });

  it("has no recipe for a connector it does not know", () => {
    expect(migrateRecipeFor("pipedrive")).toBeNull();
  });
});
