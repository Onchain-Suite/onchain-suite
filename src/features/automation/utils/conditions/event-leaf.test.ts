import { describe, expect, it } from "vitest";

import { isEventNotReceived, showsDayCount } from "./event-leaf";
import { checkEventName } from "./event-name";

describe("showsDayCount", () => {
  it.each([
    ["days", "entry", true],
    ["days", "days", true],
    ["any", "days", true],
    ["any", "entry", false],
    ["entry", "days", false],
    ["entry", "entry", false],
  ] as const)("eventSince %s, leaf %s -> %s", (since, leaf, expected) => {
    expect(showsDayCount(since, leaf)).toBe(expected);
  });
});

describe("isEventNotReceived", () => {
  const events = [{ value: "Signed_Up" }];

  it("is false for an empty name", () => {
    expect(isEventNotReceived(checkEventName(""), events)).toBe(false);
  });

  it("is false for an invalid name", () => {
    expect(isEventNotReceived(checkEventName("bad name!"), events)).toBe(false);
  });

  it("matches received events case-insensitively", () => {
    expect(isEventNotReceived(checkEventName("SIGNED_UP"), events)).toBe(false);
  });

  it("is true for a valid name nobody has sent", () => {
    expect(isEventNotReceived(checkEventName("new_one"), events)).toBe(true);
    expect(isEventNotReceived(checkEventName("new_one"), [])).toBe(true);
  });
});
