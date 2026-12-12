import { describe, expect, it } from "vitest";

import { hasDataTriggerPanel } from "./data-trigger";

describe("hasDataTriggerPanel", () => {
  it("is true only for the two data triggers", () => {
    expect(hasDataTriggerPanel("field_changed")).toBe(true);
    expect(hasDataTriggerPanel("custom_event")).toBe(true);
  });
  it("is false for anything else, including empty and wrong case", () => {
    expect(hasDataTriggerPanel("")).toBe(false);
    expect(hasDataTriggerPanel("Field_Changed")).toBe(false);
    expect(hasDataTriggerPanel("large_transfer")).toBe(false);
  });
});
