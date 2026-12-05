import { describe, expect, it } from "vitest";

import { isAutomationStatus, parseAutomationStatus } from "./automation-status";

describe("parseAutomationStatus", () => {
  it.each(["draft", "active", "paused", "archived"] as const)(
    "accepts %s",
    (s) => {
      expect(parseAutomationStatus(s)).toBe(s);
      expect(isAutomationStatus(s)).toBe(true);
    }
  );

  it.each([
    "ACTIVE",
    " active ",
    "running",
    "",
    null,
    undefined,
    7,
    {},
    ["active"],
  ])("rejects unknown wire value %j", (v) => {
    expect(parseAutomationStatus(v)).toBeNull();
    expect(isAutomationStatus(v)).toBe(false);
  });
});
