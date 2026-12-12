import { describe, expect, it } from "vitest";

import {
  canSaveSendingProfile,
  sendingProfileSavedMessage,
} from "./sending-profile-save";

describe("canSaveSendingProfile", () => {
  it("needs edit rights", () => {
    expect(canSaveSendingProfile(false, {}, { website: "https://a.xyz" })).toBe(
      false
    );
  });

  it("is blocked by any field error", () => {
    expect(
      canSaveSendingProfile(true, { website: "bad" }, { website: "x" })
    ).toBe(false);
  });

  it("is blocked when there is nothing to send", () => {
    expect(canSaveSendingProfile(true, {}, {})).toBe(false);
  });

  it("allows a valid, non-empty edit", () => {
    expect(canSaveSendingProfile(true, {}, { website: "https://a.xyz" })).toBe(
      true
    );
  });
});

describe("sendingProfileSavedMessage", () => {
  it("nudges when fields are still missing", () => {
    expect(sendingProfileSavedMessage(["website"])).toMatch(/still missing/);
  });

  it("confirms submission when nothing is missing", () => {
    expect(sendingProfileSavedMessage([])).toMatch(/submitted for review/);
  });
});
