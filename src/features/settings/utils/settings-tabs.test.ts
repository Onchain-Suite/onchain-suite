import { createLoader } from "nuqs/server";
import { describe, expect, it } from "vitest";

import {
  DEFAULT_SETTINGS_TAB,
  SETTINGS_TAB_IDS,
  settingsTabParser,
} from "../constants/settings-tabs";
import { tabs } from "./index";
import {
  filterVisibleTabs,
  isSettingsTabId,
  resolveActiveTab,
} from "./settings-tabs";

const NO_GATES = {
  isOwner: false,
  isAdmin: false,
  showSending: false,
  showFields: false,
};
const ids = (list: { id: string }[]) => list.map((t) => t.id);

describe("SETTINGS_TAB_IDS", () => {
  it("lists exactly the tabs the nav renders, in order", () => {
    expect(ids(tabs)).toEqual([...SETTINGS_TAB_IDS]);
  });
});

describe("filterVisibleTabs", () => {
  it("hides every gated tab by default", () => {
    expect(ids(filterVisibleTabs(tabs, NO_GATES))).toEqual([
      "profile",
      "account",
      "privacy",
      "team",
      "exports",
      "rewards",
    ]);
  });

  it("opens each gate independently", () => {
    const visible = (gates: Partial<typeof NO_GATES>) =>
      ids(filterVisibleTabs(tabs, { ...NO_GATES, ...gates }));
    expect(visible({ isOwner: true })).toContain("billing");
    expect(visible({ isOwner: true })).not.toContain("audit");
    expect(visible({ isAdmin: true })).toContain("audit");
    expect(visible({ isAdmin: true })).not.toContain("billing");
    expect(visible({ showSending: true })).toContain("sending");
    expect(visible({ showFields: true })).toContain("fields");
  });

  it("copes with an empty list", () => {
    expect(filterVisibleTabs([], NO_GATES)).toEqual([]);
  });
});

describe("isSettingsTabId", () => {
  it("accepts known ids only", () => {
    expect(isSettingsTabId("billing")).toBe(true);
    expect(isSettingsTabId("nonsense")).toBe(false);
    expect(isSettingsTabId("")).toBe(false);
    expect(isSettingsTabId(null)).toBe(false);
    expect(isSettingsTabId(3)).toBe(false);
  });
});

describe("resolveActiveTab", () => {
  const visible = new Set(["profile", "team"]);

  it("keeps a visible URL tab", () => {
    expect(resolveActiveTab("team", visible)).toBe("team");
  });

  it("falls back to Profile for a tab the viewer cannot see", () => {
    expect(resolveActiveTab("billing", visible)).toBe(DEFAULT_SETTINGS_TAB);
    expect(resolveActiveTab("team", new Set())).toBe(DEFAULT_SETTINGS_TAB);
  });
});

describe("settingsTabParser", () => {
  const load = createLoader({ tab: settingsTabParser });

  it("reads a valid tab", () => {
    expect(load("?tab=audit").tab).toBe("audit");
  });

  it.each(["?tab=nonsense", "?tab=", "?tab=PROFILE", "?other=1", ""])(
    "falls back to Profile for %j",
    (search) => {
      expect(load(search).tab).toBe("profile");
    }
  );
});
