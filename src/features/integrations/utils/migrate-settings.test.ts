import { describe, expect, it } from "vitest";

import type { MigrateDiscovery, MigrateSettings } from "../contracts";
import {
  capGroups,
  groupCollections,
  keyedPreviewRows,
  savedLabel,
  settingsSummary,
} from "./migrate-display";
import {
  customTargetFor,
  defaultSettings,
  mergeSettings,
  stepError,
  toSettingsPayload,
} from "./migrate-settings";

const discovery = (over: Partial<MigrateDiscovery> = {}): MigrateDiscovery => ({
  account: { label: "Acme" },
  collections: [
    { id: "a1", name: "Newsletter", kind: "audience", count: 1200 },
    { id: "t1", name: "VIP", kind: "tag", count: null },
    { id: "a2", name: "Events", kind: "audience", count: 30 },
  ],
  fields: [
    {
      key: "EMAIL",
      label: "Email",
      type: "email",
      suggestedTarget: "email",
      sample: "a@b.co",
    },
    {
      key: "FNAME",
      label: "First name",
      type: "string",
      suggestedTarget: "name",
      sample: "Ada",
    },
    {
      key: "PLAN",
      label: "Plan Tier",
      type: "string",
      suggestedTarget: "custom:plan_tier",
      sample: "pro",
    },
    {
      key: "ODD",
      label: "Odd",
      type: "string",
      suggestedTarget: "not-a-target",
      sample: null,
    },
  ],
  supports: { unsubscribed: true, activeSince: true, schedule: true },
  ...over,
});

const saved = (over: Partial<MigrateSettings> = {}): MigrateSettings => ({
  selection: { mode: "some", collectionIds: ["a1", "gone"] },
  includeUnsubscribed: true,
  activeSinceDays: 90,
  fieldMap: [
    { source: "EMAIL", target: "email", createField: false },
    { source: "FNAME", target: null, createField: false },
    { source: "REMOVED", target: "name", createField: false },
  ],
  duplicates: "update",
  sourceTag: "legacy",
  consent: "double_opt_in",
  schedule: "daily",
  ...over,
});

describe("defaultSettings", () => {
  it("brings everything, mapped from the suggestions", () => {
    const s = defaultSettings("mailchimp", discovery());
    expect(s.selection).toEqual({ mode: "all", collectionIds: [] });
    expect(s.includeUnsubscribed).toBe(false);
    expect(s.activeSinceDays).toBeNull();
    expect(s.fieldMap).toEqual([
      { source: "EMAIL", target: "email", createField: false },
      { source: "FNAME", target: "name", createField: false },
      { source: "PLAN", target: "custom:plan_tier", createField: true },
      { source: "ODD", target: null, createField: false },
    ]);
    expect(s.duplicates).toBe("update");
    expect(s.sourceTag).toBe("from-mailchimp");
    expect(s.consent).toBe("keep");
    expect(s.schedule).toBe("once");
  });
});

describe("mergeSettings", () => {
  it("prefills the map from suggestions when the saved one is empty", () => {
    const saved = { ...defaultSettings("kit", discovery()), fieldMap: [] };
    expect(mergeSettings("kit", discovery(), saved).fieldMap).toEqual(
      defaultSettings("kit", discovery()).fieldMap
    );
  });

  it("is the defaults when nothing is saved", () => {
    expect(mergeSettings("kit", discovery(), null)).toEqual(
      defaultSettings("kit", discovery())
    );
  });

  it("keeps saved choices, drops what the source no longer has", () => {
    const s = mergeSettings("kit", discovery(), saved());
    expect(s.selection).toEqual({ mode: "some", collectionIds: ["a1"] });
    expect(s.includeUnsubscribed).toBe(true);
    expect(s.activeSinceDays).toBe(90);
    expect(s.fieldMap).toEqual([
      { source: "EMAIL", target: "email", createField: false },
      { source: "FNAME", target: null, createField: false },
      // New since the save: its default mapping.
      { source: "PLAN", target: "custom:plan_tier", createField: true },
      { source: "ODD", target: null, createField: false },
    ]);
    expect(s.duplicates).toBe("update");
    expect(s.sourceTag).toBe("legacy");
    expect(s.consent).toBe("double_opt_in");
    expect(s.schedule).toBe("daily");
  });

  it("resets choices the source cannot honour", () => {
    const s = mergeSettings(
      "kit",
      discovery({
        supports: { unsubscribed: false, activeSince: false, schedule: false },
      }),
      saved()
    );
    expect(s.includeUnsubscribed).toBe(false);
    expect(s.activeSinceDays).toBeNull();
    expect(s.schedule).toBe("once");
  });

  it("drops a saved target this app does not know", () => {
    const s = mergeSettings(
      "kit",
      discovery(),
      saved({
        fieldMap: [{ source: "EMAIL", target: "bogus", createField: true }],
      })
    );
    expect(s.fieldMap[0]).toEqual({
      source: "EMAIL",
      target: null,
      createField: false,
    });
  });
});

describe("toSettingsPayload", () => {
  it("clears ids for everything and trims the tag", () => {
    const p = toSettingsPayload(
      saved({
        selection: { mode: "all", collectionIds: ["a1"] },
        sourceTag: "  vip  ",
      })
    );
    expect(p.selection).toEqual({ mode: "all", collectionIds: [] });
    expect(p.sourceTag).toBe("vip");
  });

  it("sends a blank tag as null and createField only for custom targets", () => {
    const p = toSettingsPayload(
      saved({
        sourceTag: "  ",
        fieldMap: [{ source: "EMAIL", target: "email", createField: true }],
      })
    );
    expect(p.sourceTag).toBeNull();
    expect(p.fieldMap[0]?.createField).toBe(false);
  });
});

describe("stepError", () => {
  const base = defaultSettings("kit", discovery());

  it("needs a pick when not everything", () => {
    expect(
      stepError("choose", {
        ...base,
        selection: { mode: "some", collectionIds: [] },
      })
    ).toMatch(/at least one/);
    expect(stepError("choose", base)).toBeNull();
  });

  it("checks nothing on the map for a source whose runs ignore it", () => {
    expect(stepError("map", { ...base, fieldMap: [] }, false)).toBeNull();
  });

  it("needs email or wallet, and one field per target", () => {
    expect(stepError("map", base)).toBeNull();
    expect(
      stepError("map", {
        ...base,
        fieldMap: [{ source: "FNAME", target: "name", createField: false }],
      })
    ).toMatch(/Email or Wallet/);
    expect(
      stepError("map", {
        ...base,
        fieldMap: [
          { source: "A", target: "wallet", createField: false },
          { source: "B", target: "wallet", createField: false },
        ],
      })
    ).toMatch(/Only one field can go to Wallet/);
    expect(
      stepError("map", {
        ...base,
        fieldMap: [
          { source: "A", target: "wallet", createField: false },
          { source: "B", target: "tags", createField: false },
          { source: "C", target: "tags", createField: false },
        ],
      })
    ).toBeNull();
  });
});

describe("helpers", () => {
  it("names a new custom field from its label", () => {
    expect(customTargetFor("Plan Tier")).toBe("custom:plan_tier");
    expect(customTargetFor("  %%  ")).toBe("custom:field");
    expect(customTargetFor("2024 Spend")).toBe("custom:f_2024_spend");
  });

  it("groups collections by kind and caps across groups", () => {
    const groups = groupCollections(discovery().collections);
    expect(groups.map((g) => [g.label, g.items.length])).toEqual([
      ["Audiences", 2],
      ["Tags", 1],
    ]);
    expect(capGroups(groups, 2).map((g) => [g.label, g.items.length])).toEqual([
      ["Audiences", 2],
    ]);
  });

  it("summarises saved settings in one line", () => {
    const defaults = defaultSettings("kit", discovery());
    expect(
      settingsSummary({ ...defaults, saved: false, updatedAt: null })
    ).toBe(
      "Not saved yet: the defaults apply: everything, 3 fields mapped, updates existing contacts, runs once."
    );
    const twoHoursAgo = new Date(Date.now() - 2 * 3_600_000).toISOString();
    expect(
      settingsSummary(
        { ...defaults, saved: true, updatedAt: twoHoursAgo },
        false
      )
    ).toBe(
      "Settings saved 2 hours ago: everything, updates existing contacts, runs once."
    );
  });

  it("says saved without a time when the server has none", () => {
    const defaults = defaultSettings("kit", discovery());
    expect(savedLabel({ ...defaults, saved: true, updatedAt: null })).toBe(
      "Settings saved"
    );
    expect(savedLabel({ ...defaults, saved: null, updatedAt: null })).toBe(
      "Settings saved"
    );
  });
});

describe("keyedPreviewRows", () => {
  it("keys rows by who they are, counting repeats", () => {
    const row = {
      email: "a@b.co",
      wallet: null,
      name: null,
      collections: [],
      fields: {},
    };
    expect(keyedPreviewRows([row, row]).map((k) => k.key)).toEqual([
      "|a@b.co|",
      "|a@b.co|#1",
    ]);
  });
});
