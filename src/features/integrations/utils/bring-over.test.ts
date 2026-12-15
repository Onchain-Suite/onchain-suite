import { describe, expect, it } from "vitest";

import type { MigrateDiscovery, MigrateSettings } from "../contracts";
import { bringOverFor } from "../data/recipes/bring-over";
import type { BringOverSpec } from "../types/bring-over";
import {
  applyBringOver,
  bringOverKey,
  defaultPicks,
  normalizePicks,
  readPicks,
  selectAllState,
  toggleAll,
  togglePick,
  writePicks,
} from "./bring-over";
import { defaultSettings } from "./migrate-settings";

const mailchimp = bringOverFor("mailchimp") as BringOverSpec;

const discovery: MigrateDiscovery = {
  account: { label: "Acme" },
  collections: [
    { id: "aud1", name: "Newsletter", kind: "audience", count: 10 },
    { id: "aud1:1", name: "VIP", kind: "tag", count: 2 },
    { id: "aud1:2", name: "Active", kind: "segment", count: 4 },
  ],
  fields: [
    {
      key: "email_address",
      label: "Email",
      type: "email",
      suggestedTarget: "email",
      sample: null,
    },
    {
      key: "merge_fields.PLAN",
      label: "Plan",
      type: "string",
      suggestedTarget: "custom:plan",
      sample: null,
    },
  ],
  supports: { unsubscribed: true, activeSince: true, schedule: true },
};

const base = (): MigrateSettings => defaultSettings("mailchimp", discovery);

describe("bring-over picks", () => {
  it("starts on everything except unsubscribed contacts", () => {
    expect(defaultPicks(mailchimp)).toEqual([
      "contacts",
      "audiences",
      "tags",
      "segments",
      "fields",
    ]);
  });

  it("keeps contacts on and drops unknown ids", () => {
    expect(normalizePicks(mailchimp, ["tags", "nope"])).toEqual([
      "contacts",
      "tags",
    ]);
    expect(togglePick(mailchimp, ["contacts", "tags"], "contacts")).toEqual([
      "contacts",
      "tags",
    ]);
  });

  it("never drops the last where-from option", () => {
    expect(togglePick(mailchimp, ["contacts", "tags"], "tags")).toEqual([
      "contacts",
      "tags",
    ]);
    expect(
      togglePick(mailchimp, ["contacts", "tags", "fields"], "fields")
    ).toEqual(["contacts", "tags"]);
  });

  it("selects all, then back to the least that brings someone", () => {
    const all = toggleAll(mailchimp, ["contacts", "tags"]);
    expect(all).toHaveLength(mailchimp.options.length);
    expect(toggleAll(mailchimp, all)).toEqual(["contacts", "audiences"]);
  });
});

describe("applyBringOver", () => {
  it("changes nothing without picks", () => {
    const s = base();
    expect(applyBringOver(s, discovery, mailchimp, null)).toBe(s);
  });

  it("is everything when every where-from option is picked", () => {
    const s = applyBringOver(
      { ...base(), selection: { mode: "some", collectionIds: ["x"] } },
      discovery,
      mailchimp,
      defaultPicks(mailchimp)
    );
    expect(s.selection).toEqual({ mode: "all", collectionIds: [] });
    expect(s.includeUnsubscribed).toBe(false);
  });

  it("selects the collections of the picked kinds", () => {
    const s = applyBringOver(base(), discovery, mailchimp, [
      "tags",
      "segments",
    ]);
    expect(s.selection).toEqual({
      mode: "some",
      collectionIds: ["aud1:1", "aud1:2"],
    });
  });

  it("brings unsubscribed contacts only where the source supports it", () => {
    const picks = [...defaultPicks(mailchimp), "unsubscribed"];
    expect(
      applyBringOver(base(), discovery, mailchimp, picks).includeUnsubscribed
    ).toBe(true);
    expect(
      applyBringOver(
        base(),
        {
          ...discovery,
          supports: { ...discovery.supports, unsubscribed: false },
        },
        mailchimp,
        picks
      ).includeUnsubscribed
    ).toBe(false);
  });

  it("skips every custom field when custom fields are off", () => {
    const s = applyBringOver(base(), discovery, mailchimp, ["audiences"]);
    expect(s.fieldMap).toEqual([
      { source: "email_address", target: "email", createField: false },
      { source: "merge_fields.PLAN", target: null, createField: false },
    ]);
  });

  it("matches exact collection ids (Attio's People object)", () => {
    const attio = bringOverFor("attio") as BringOverSpec;
    const d: MigrateDiscovery = {
      ...discovery,
      collections: [
        { id: "object:people", name: "People", kind: "object", count: null },
        { id: "list:1", name: "Leads", kind: "list", count: null },
      ],
    };
    const s = applyBringOver(defaultSettings("attio", d), d, attio, ["people"]);
    expect(s.selection).toEqual({
      mode: "some",
      collectionIds: ["object:people"],
    });
  });
});

describe("bring-over storage", () => {
  const memory = () => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => {
        m.set(k, v);
      },
      removeItem: (k: string) => {
        m.delete(k);
      },
    };
  };

  it("round-trips picks per connector, kept to the spec", () => {
    const store = memory();
    writePicks(store, "mailchimp", ["tags", "bogus"]);
    expect(readPicks(store, "mailchimp", mailchimp)).toEqual([
      "contacts",
      "tags",
    ]);
    writePicks(store, "mailchimp", null);
    expect(readPicks(store, "mailchimp", mailchimp)).toBeNull();
  });

  it("reads nothing from garbage or no storage", () => {
    const store = memory();
    store.setItem(bringOverKey("mailchimp"), "{not json");
    expect(readPicks(store, "mailchimp", mailchimp)).toBeNull();
    expect(readPicks(null, "mailchimp", mailchimp)).toBeNull();
  });
});

describe("bring-over specs", () => {
  it("only ever offers targets the settings can carry", () => {
    for (const id of ["mailchimp", "klaviyo", "kit", "hubspot", "braze"]) {
      const spec = bringOverFor(id) as BringOverSpec;
      for (const o of spec.options) {
        expect(["contacts", "collections", "unsubscribed", "fields"]).toContain(
          o.target.kind
        );
      }
    }
  });
});

describe("selectAllState", () => {
  const ids = mailchimp.options.map((o) => o.id);

  it("is checked when every option is picked, contacts counting as picked", () => {
    expect(selectAllState(mailchimp, ids)).toBe(true);
    // Contacts are always on, so leaving them out of picks changes nothing.
    expect(
      selectAllState(
        mailchimp,
        ids.filter((id) => id !== "contacts")
      )
    ).toBe(true);
  });

  it("is in between when some are picked, like the defaults", () => {
    expect(selectAllState(mailchimp, defaultPicks(mailchimp))).toBe(
      "indeterminate"
    );
  });

  it("is unchecked when only the always-on contacts are picked", () => {
    expect(selectAllState(mailchimp, ["contacts"])).toBe(false);
  });

  it("ignores Soon items, which cannot be picked", () => {
    expect(mailchimp.soon.length).toBeGreaterThan(0);
    expect(selectAllState(mailchimp, ids)).toBe(true);
  });
});

describe("zoho bring-over", () => {
  const zoho = bringOverFor("zoho") as BringOverSpec;
  const zohoDiscovery: MigrateDiscovery = {
    ...discovery,
    collections: [
      { id: "module:Contacts", name: "Contacts", kind: "object", count: 40 },
      { id: "module:Leads", name: "Leads", kind: "object", count: 12 },
      { id: "view:Contacts:9", name: "Hot", kind: "segment", count: 5 },
    ],
  };

  it("reads Contacts only when Leads and views are off", () => {
    const out = applyBringOver(
      defaultSettings("zoho", zohoDiscovery),
      zohoDiscovery,
      zoho,
      ["contacts", "fields"]
    );
    expect(out.selection).toEqual({
      mode: "some",
      collectionIds: ["module:Contacts"],
    });
  });

  it("brings opted-out people in suppressed only when picked", () => {
    const out = applyBringOver(
      defaultSettings("zoho", zohoDiscovery),
      zohoDiscovery,
      zoho,
      ["contacts", "leads", "views", "unsubscribed"]
    );
    expect(out.selection.mode).toBe("all");
    expect(out.includeUnsubscribed).toBe(true);
  });
});
