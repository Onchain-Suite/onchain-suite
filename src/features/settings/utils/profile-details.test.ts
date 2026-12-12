import { describe, expect, it } from "vitest";

import {
  buildProfilePayload,
  emailLabel,
  fullNameLabel,
  profileFormFromData,
  timezoneLabel,
  withPreferenceValue,
} from "./profile-details";
import { EMPTY_PROFILE_FORM } from "@/settings/constants/profile-details";
import type { UserProfileData } from "@/settings/types/user-profile";

const profile = (over: Partial<UserProfileData> = {}): UserProfileData => ({
  rawProfile: {},
  fullName: "Ada Lovelace",
  email: "ada@example.com",
  firstName: "Ada",
  lastName: "Lovelace",
  timezone: "Europe/Paris",
  twoFactorEnabled: false,
  preferences: [
    { id: "tips", label: "Tips", value: true, payloadKey: "tipsEmails" },
    { id: "zkIntegration", label: "ZK", value: true },
  ],
  ...over,
});

describe("profileFormFromData", () => {
  it("returns the empty form while there is no profile", () => {
    expect(profileFormFromData(undefined)).toBe(EMPTY_PROFILE_FORM);
  });

  it("splits the ZK preference out of the email preferences", () => {
    const form = profileFormFromData(profile());
    expect(form.zkIntegration).toBe(true);
    expect(form.preferences.map((p) => p.id)).toEqual(["tips"]);
    expect(form.email).toBe("ada@example.com");
  });

  it("defaults ZK to false when the profile has no such preference", () => {
    expect(
      profileFormFromData(profile({ preferences: [] })).zkIntegration
    ).toBe(false);
  });
});

describe("buildProfilePayload", () => {
  it("joins and trims the name and mirrors the ZK flag under both keys", () => {
    const payload = buildProfilePayload({
      ...EMPTY_PROFILE_FORM,
      firstName: "Ada",
      lastName: "",
      timezone: "UTC",
      zkIntegration: true,
    });
    expect(payload).toEqual({
      name: "Ada",
      timezone: "UTC",
      zkIntegration: true,
      zk_integration: true,
    });
  });

  it("sends only preferences that have a payload key", () => {
    const payload = buildProfilePayload({
      ...EMPTY_PROFILE_FORM,
      preferences: [
        { id: "tips", label: "Tips", value: false, payloadKey: "tipsEmails" },
        { id: "marketing", label: "Marketing", value: true },
      ],
    });
    expect(payload.tipsEmails).toBe(false);
    expect(payload).not.toHaveProperty("marketing");
  });

  it("sends an empty name for an empty form", () => {
    expect(buildProfilePayload(EMPTY_PROFILE_FORM).name).toBe("");
  });
});

describe("withPreferenceValue", () => {
  const prefs = profileFormFromData(profile()).preferences;

  it("switches only the matching preference", () => {
    const next = withPreferenceValue(prefs, "tips", false);
    expect(next[0].value).toBe(false);
    expect(prefs[0].value).toBe(true);
  });

  it("leaves everything alone for an unknown id", () => {
    expect(withPreferenceValue(prefs, "marketing", true)).toEqual(prefs);
  });
});

describe("labels", () => {
  it("falls back to a dash for blank names and emails", () => {
    expect(fullNameLabel("  ")).toBe("-");
    expect(fullNameLabel(undefined)).toBe("-");
    expect(fullNameLabel(42)).toBe("-");
    expect(fullNameLabel("Ada")).toBe("Ada");
    expect(emailLabel("")).toBe("-");
    expect(emailLabel("a@b.co")).toBe("a@b.co");
  });

  it("has no timezone label when it is unknown (never a made-up UTC)", () => {
    expect(timezoneLabel("")).toBeNull();
    expect(timezoneLabel("  ")).toBeNull();
    expect(timezoneLabel(undefined)).toBeNull();
    expect(timezoneLabel(7)).toBeNull();
    expect(timezoneLabel("Europe/Paris")).toBe("Europe/Paris");
  });
});
