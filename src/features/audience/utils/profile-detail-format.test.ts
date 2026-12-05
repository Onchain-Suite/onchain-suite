import { describe, expect, it } from "vitest";

import {
  activityIconKind,
  churnTone,
  emailStatusTone,
  formatUsd,
  profileStatusTone,
} from "./profile-detail-format";

describe("formatUsd", () => {
  it("formats finite numbers and blanks the rest", () => {
    expect(formatUsd(1234.5)).toBe("$1,234.50");
    expect(formatUsd(0.4)).toBe("$0.40");
    expect(formatUsd(undefined)).toBe("-");
    expect(formatUsd(Number.NaN)).toBe("-");
  });
});

describe("activityIconKind", () => {
  it("maps event types", () => {
    expect(activityIconKind("Email_Open")).toBe("open");
    expect(activityIconKind("link_click")).toBe("click");
    expect(activityIconKind("swap")).toBe("chain");
    expect(activityIconKind("tag_added")).toBe("tag");
    expect(activityIconKind("profile_created")).toBe("profile");
    expect(activityIconKind("other")).toBe("other");
  });
});

describe("tones", () => {
  it("falls back to the neutral tone", () => {
    expect(profileStatusTone("verified")).toBe("verified");
    expect(profileStatusTone("x")).toBe("other");
    expect(emailStatusTone("bounced")).toBe("bounced");
    expect(emailStatusTone("sent")).toBe("other");
    expect(churnTone("high")).toBe("high");
    expect(churnTone(undefined)).toBe("low");
  });
});
