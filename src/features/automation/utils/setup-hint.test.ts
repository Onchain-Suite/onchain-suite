import { describe, expect, it } from "vitest";

import { setupHintOf } from "@/automation/utils/setup-hint";

describe("setupHintOf", () => {
  it("returns the hint only when the node needs setup", () => {
    expect(setupHintOf({ needsSetup: true, setupHint: "Pick a list" })).toBe(
      "Pick a list"
    );
    expect(setupHintOf({ needsSetup: false, setupHint: "x" })).toBe("");
    expect(setupHintOf(null)).toBe("");
    expect(setupHintOf(undefined)).toBe("");
  });
});
