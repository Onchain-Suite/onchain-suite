import { describe, expect, it } from "vitest";

import { connectorFor } from "../data/connectors";
import { MIGRATIONS } from "../data/migrations";
import { appRecipeFor } from "../data/recipes/app-recipes";
import type { AppRecipe } from "../types/app-recipe";
import type { ConnectorDef } from "../types/connectors";
import type { Migration } from "../types/sources";
import {
  appTitle,
  credentialName,
  migrateSentence,
  migrateTitle,
  sourceTitle,
} from "./connect-copy";

const migration = (id: string) =>
  MIGRATIONS.find((m) => m.id === id) as Migration;
const def = (id: string) => connectorFor(id) as ConnectorDef;

describe("connect copy", () => {
  it("titles a migration by what it can do", () => {
    expect(migrateTitle(migration("mailchimp"), true)).toBe(
      "Connect Mailchimp to migrate"
    );
    expect(migrateTitle(migration("substack"), false)).toBe(
      "Migrate from Substack"
    );
    expect(migrateTitle(migration("csv"), false)).toBe("Import a CSV file");
  });

  it("names the credential as it reads in a sentence", () => {
    expect(credentialName(def("mailchimp"))).toBe("API key");
    expect(credentialName(def("klaviyo"))).toBe("private API key");
    expect(credentialName(def("attio"))).toBe("access token");
    expect(credentialName(def("braze"))).toBe("REST API key");
    expect(credentialName(def("hubspot"))).toBe("credentials");
  });

  it("says how a migration connects", () => {
    expect(migrateSentence("EmailOctopus", def("emailoctopus"))).toBe(
      "We'll use your API key to read your EmailOctopus account and migrate it over. You can disconnect at any time."
    );
    expect(migrateSentence("HubSpot", def("hubspot"))).toMatch(
      /^You'll sign in at HubSpot and approve read access/
    );
  });

  it("titles a source by its job", () => {
    expect(
      sourceTitle({ id: "privy", name: "Privy", kind: "wallet-auth" }, true)
    ).toBe("Connect Privy to sync your users");
    expect(
      sourceTitle({ id: "sdk", name: "Our SDK", kind: "product" }, true)
    ).toBe("Set up Our SDK");
    expect(sourceTitle({ id: "x", name: "Foo", kind: "pipe" }, false)).toBe(
      "Connect Foo"
    );
  });

  it("titles an app by its job", () => {
    const r = (id: string) => appRecipeFor(id) as AppRecipe;
    expect(appTitle(r("slack"), true)).toBe("Connect Slack to send alerts");
    expect(appTitle(r("canva"), true)).toBe("Connect Canva to import designs");
    expect(appTitle(r("google-lead-ads"), true)).toBe(
      "Connect Google Lead Ads to capture leads"
    );
    expect(appTitle(r("shopify"), false)).toBe("Shopify");
    expect(appTitle(r("shopify"), true)).toBe(
      "Connect Shopify to sync your store"
    );
  });
});
