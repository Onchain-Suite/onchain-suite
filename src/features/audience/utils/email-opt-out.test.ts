import { describe, expect, it } from "vitest";

import {
  emailChannelStatus,
  emailOptOut,
} from "@/audience/utils/email-opt-out";
import { profileReach } from "@/audience/utils/profile-reach";

// The staging row that showed as email-reachable: the server's channels say
// email, the attributes say the contact unsubscribed.
const unsubscribed = {
  email: "a@b.com",
  channels: { email: true, inapp: false },
  attributes: {
    emailUnsubscribed: true,
    emailUnsubscribedAt: "2026-12-10T10:00:00.000Z",
  },
};

describe("emailOptOut", () => {
  it("reads an unsubscribe from attributes", () => {
    expect(emailOptOut(unsubscribed)).toBe("unsubscribed");
  });

  it("reads a suppression from attributes or the suppressed-email tag", () => {
    expect(emailOptOut({ attributes: { suppressed: true } })).toBe(
      "suppressed"
    );
    expect(emailOptOut({ tags: [{ name: "suppressed-email" }] })).toBe(
      "suppressed"
    );
    expect(emailOptOut({ tags: ["suppressed-email"] })).toBe("suppressed");
  });

  // The backend's order: a contact flagged both ways is suppressed.
  it("prefers suppressed over unsubscribed", () => {
    expect(
      emailOptOut({
        attributes: { suppressed: true, emailUnsubscribed: true },
      })
    ).toBe("suppressed");
  });

  it("is null when nothing opts the contact out", () => {
    expect(emailOptOut({ email: "a@b.com" })).toBeNull();
    expect(
      emailOptOut({
        attributes: { emailUnsubscribed: false, suppressed: "yes" },
      })
    ).toBeNull();
    expect(
      emailOptOut({ attributes: [true], tags: "suppressed-email" })
    ).toBeNull();
    expect(emailOptOut(null)).toBeNull();
  });
});

describe("profileReach with an opt-out", () => {
  it("takes email away and leaves push alone", () => {
    expect(profileReach(unsubscribed)).toEqual({ email: false, push: false });
    expect(
      profileReach({
        channels: { email: true, inapp: true },
        attributes: { suppressed: true },
      })
    ).toEqual({ email: false, push: true });
  });

  it("applies on the presence fallback too", () => {
    expect(
      profileReach({
        email: "a@b.com",
        attributes: { emailUnsubscribed: true },
      })
    ).toEqual({ email: false, push: false });
  });
});

describe("emailChannelStatus", () => {
  it("keeps the address and leads with why it is off", () => {
    expect(emailChannelStatus("a@b.com", "unsubscribed")).toBe(
      "Unsubscribed · a@b.com"
    );
    expect(emailChannelStatus(undefined, "suppressed")).toBe(
      "Suppressed · ZK-protected · identity hidden"
    );
    expect(emailChannelStatus("a@b.com", null)).toBe("a@b.com");
  });
});
