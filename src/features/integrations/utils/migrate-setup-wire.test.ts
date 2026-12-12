import { describe, expect, it } from "vitest";

import { toDiscovery, toSettings, toSettingsRead } from "./migrate-setup-wire";

describe("toDiscovery", () => {
  it("reads a malformed body as an empty source that supports nothing", () => {
    expect(toDiscovery(null)).toEqual({
      account: { label: "" },
      collections: [],
      fields: [],
      supports: { unsubscribed: false, activeSince: false, schedule: false },
    });
  });

  it("drops entries without an id and defaults unknown kinds and types", () => {
    const d = toDiscovery({
      collections: [
        { id: "s1", name: "Q3", kind: "segment", count: 4 },
        { id: "x", kind: "planet", count: -1 },
        { name: "no id" },
      ],
      fields: [{ key: "k", type: "emoji" }, { label: "no key" }],
    });
    expect(d.collections).toEqual([
      { id: "s1", name: "Q3", kind: "segment", count: 4 },
      { id: "x", name: "x", kind: "list", count: null },
    ]);
    expect(d.fields).toEqual([
      {
        key: "k",
        label: "k",
        type: "string",
        suggestedTarget: null,
        sample: null,
      },
    ]);
  });
});

describe("toSettings", () => {
  it("is null for a body that is not settings", () => {
    expect(toSettings("nope")).toBeNull();
  });

  it("reads unknown choices as their safe defaults", () => {
    const s = toSettings({
      selection: { mode: "weird", collectionIds: ["a", 2] },
      activeSinceDays: -3,
      duplicates: "merge",
      consent: "yes",
      schedule: "weekly",
    });
    expect(s).toMatchObject({
      selection: { mode: "all", collectionIds: ["a"] },
      activeSinceDays: null,
      duplicates: "fill_empty",
      consent: "keep",
      schedule: "once",
      sourceTag: null,
    });
  });
});

describe("toSettingsRead", () => {
  it("keeps saved and updatedAt", () => {
    const s = toSettingsRead({
      selection: { mode: "some", collectionIds: ["list:42", "a1:s9"] },
      saved: true,
      updatedAt: "2026-12-12T09:00:00.000Z",
    });
    expect(s?.saved).toBe(true);
    expect(s?.updatedAt).toBe("2026-12-12T09:00:00.000Z");
    // Collection ids are opaque: round-tripped exactly.
    expect(s?.selection.collectionIds).toEqual(["list:42", "a1:s9"]);
  });

  it("reads a missing saved flag as unknown and a bad date as none", () => {
    const s = toSettingsRead({ updatedAt: "yesterday-ish" });
    expect(s?.saved).toBeNull();
    expect(s?.updatedAt).toBeNull();
  });
});
