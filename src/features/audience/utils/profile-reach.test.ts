import { describe, expect, it } from "vitest";

import { profileReach, readChannels } from "@/audience/utils/profile-reach";

describe("profileReach", () => {
  it("counts an imported contact with a plain email as email-reachable (no channels object)", () => {
    // The exact case /audience/overview under-counts: present email, unverified,
    // no channels payload. Must be email-reachable, not push.
    expect(profileReach({ email: "a@b.com", status: "pending" })).toEqual({
      email: true,
      push: false,
    });
  });

  it("prefers the server channels object when present", () => {
    expect(
      profileReach({
        email: "a@b.com",
        channels: { email: false, inapp: true },
      })
    ).toEqual({ email: false, push: true });
  });

  it("treats a synthetic wallet-placeholder email as no email channel", () => {
    expect(profileReach({ email: "0xabc@wallet.onchainsuite.local" })).toEqual({
      email: false,
      push: false,
    });
  });

  it("is push-reachable from a wallet, and a verified wallet is email-reachable", () => {
    expect(
      profileReach({
        walletAddress: "0x1111111111111111111111111111111111111111",
        status: "verified",
      })
    ).toEqual({ email: true, push: true });
    expect(
      profileReach({
        walletAddress: "0x2222222222222222222222222222222222222222",
        status: "pending",
      })
    ).toEqual({ email: false, push: true });
  });
});

describe("readChannels", () => {
  it("returns the channels object only when it is a plain object", () => {
    expect(readChannels({ channels: { email: true } })).toEqual({
      email: true,
    });
    expect(readChannels({ channels: [true] })).toBeNull();
    expect(readChannels({})).toBeNull();
    expect(readChannels(null)).toBeNull();
  });
});
