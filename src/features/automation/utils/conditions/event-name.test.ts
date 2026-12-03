import { describe, expect, it } from "vitest";

import {
  EVENT_NAME_PATTERN,
  eventNameStatus,
  normalizeEventName,
} from "./event-name";

describe("normalizeEventName", () => {
  it("trims and lower-cases, as the backend compares names", () => {
    expect(normalizeEventName("  Passport_Completed ")).toBe(
      "passport_completed"
    );
  });
});

describe("EVENT_NAME_PATTERN", () => {
  it("accepts the backend's character set up to 64 characters", () => {
    expect(EVENT_NAME_PATTERN.test("stamp.earned:v2-beta_1")).toBe(true);
    expect(EVENT_NAME_PATTERN.test("a".repeat(64))).toBe(true);
    expect(EVENT_NAME_PATTERN.test("a".repeat(65))).toBe(false);
    expect(EVENT_NAME_PATTERN.test("has space")).toBe(false);
    expect(EVENT_NAME_PATTERN.test("emoji🎉")).toBe(false);
    expect(EVENT_NAME_PATTERN.test("")).toBe(false);
  });
});

describe("eventNameStatus", () => {
  const known = ["stamp_earned", "email_opened"];

  it("is empty for nothing typed", () => {
    expect(eventNameStatus("   ", known)).toBe("empty");
  });

  it("knows a name the workspace has sent, whatever its case", () => {
    expect(eventNameStatus("Stamp_Earned", known)).toBe("known");
  });

  it("accepts a valid name the workspace has not sent yet", () => {
    expect(eventNameStatus("passport_completed", known)).toBe("not_received");
    expect(eventNameStatus("passport_completed", [])).toBe("not_received");
  });

  it("refuses a name the backend would reject", () => {
    expect(eventNameStatus("passport completed", known)).toBe("invalid");
    expect(eventNameStatus("x".repeat(65), known)).toBe("invalid");
  });
});
