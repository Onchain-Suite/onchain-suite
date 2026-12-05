import { describe, expect, it } from "vitest";

import { automationIdFrom } from "./automation-list-actions";

describe("automationIdFrom", () => {
  it("reads a string id", () => {
    expect(automationIdFrom({ automationId: "a1" })).toBe("a1");
  });
  it.each([
    null,
    undefined,
    "x",
    {},
    { automationId: 5 },
    { automationId: "" },
  ])("is null for %j", (v) => {
    expect(automationIdFrom(v)).toBeNull();
  });
});
