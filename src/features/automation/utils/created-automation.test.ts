import { describe, expect, it } from "vitest";

import { readCreatedAutomationId } from "./created-automation";

describe("readCreatedAutomationId", () => {
  it("reads the id", () => {
    expect(readCreatedAutomationId({ automationId: "a1" })).toBe("a1");
  });

  it.each([
    undefined,
    null,
    "a1",
    [],
    {},
    { automationId: "" },
    { automationId: 7 },
    { automationId: null },
  ])("returns undefined for %j", (res) => {
    expect(readCreatedAutomationId(res)).toBeUndefined();
  });
});
