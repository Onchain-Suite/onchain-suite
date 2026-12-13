import { describe, expect, it } from "vitest";

import {
  EMPTY_AI_SETTINGS_DRAFT,
  isAiSettingsDirty,
  seedAiSettingsDraft,
} from "./ai-settings-form";
import type { AiSettings } from "@/settings/messaging-settings.service";

const saved: AiSettings = { enabled: false, who: "admins" };

describe("ai settings form", () => {
  it("starts on, for everyone", () => {
    expect(EMPTY_AI_SETTINGS_DRAFT).toEqual({ enabled: true, who: "everyone" });
  });

  it("seeds from the saved settings, keeping a real false", () => {
    expect(seedAiSettingsDraft(saved)).toEqual({
      enabled: false,
      who: "admins",
    });
  });

  it("is never dirty before the settings load", () => {
    expect(isAiSettingsDirty(EMPTY_AI_SETTINGS_DRAFT, undefined)).toBe(false);
  });

  it("is clean when the draft matches and dirty when either field differs", () => {
    expect(isAiSettingsDirty(seedAiSettingsDraft(saved), saved)).toBe(false);
    expect(isAiSettingsDirty({ enabled: true, who: "admins" }, saved)).toBe(
      true
    );
    expect(isAiSettingsDirty({ enabled: false, who: "everyone" }, saved)).toBe(
      true
    );
  });
});
