import { describe, expect, it } from "vitest";

import {
  describeHealthFactorRun,
  describeSkippedWatches,
  describeTestTriggerOutcome,
} from "./trigger-test-outcome";

describe("describeTestTriggerOutcome", () => {
  it("warns when no live automation matched", () => {
    const out = describeTestTriggerOutcome({ matchedAutomations: 0 });
    expect(out.tone).toBe("warning");
    expect(out.message).toContain("no live automation matched");
  });

  it("explains a match that enrolled nobody", () => {
    const out = describeTestTriggerOutcome({
      matchedAutomations: 1,
      entries: 0,
    });
    expect(out.tone).toBe("info");
    expect(out.message).toContain("Matched 1 automation, but nobody");
  });

  it("reports enrolled entries across automations", () => {
    const out = describeTestTriggerOutcome({
      matchedAutomations: 2,
      entries: 1,
    });
    expect(out).toEqual({
      tone: "success",
      message:
        "Test event enrolled 1 entry across 2 automations. Open the Entries tab to watch it run.",
    });
  });

  it("treats a missing result as no match", () => {
    expect(describeTestTriggerOutcome(undefined).tone).toBe("warning");
  });
});

describe("describeHealthFactorRun", () => {
  it("separates read-nothing from read-fine", () => {
    expect(describeHealthFactorRun({}).tone).toBe("warning");
    expect(describeHealthFactorRun({ positionsRead: 1, crossings: 0 })).toEqual(
      {
        tone: "success",
        message: "Read 1 position - none crossed your threshold.",
      }
    );
    expect(
      describeHealthFactorRun({ positionsRead: 3, crossings: 2 }).message
    ).toBe("Read 3 positions - 2 crossed and entered the flow.");
  });
});

describe("describeSkippedWatches", () => {
  it("pluralizes and keeps each verb's wording", () => {
    expect(describeSkippedWatches(1, "Published")).toBe(
      "Published, but 1 trigger isn't live yet - see the issue list above the canvas."
    );
    expect(describeSkippedWatches(2, "Turned on")).toBe(
      "Turned on, but 2 triggers aren't live - see the issue list above the canvas."
    );
  });
});
