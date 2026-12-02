import { describe, expect, it } from "vitest";

import { nodeTriggerType, resolveTriggerType } from "./trigger-type";

describe("nodeTriggerType", () => {
  it("reads a palette trigger from data.triggerType", () => {
    expect(
      nodeTriggerType({ type: "trigger", data: { triggerType: "tag_added" } })
    ).toBe("tag_added");
  });

  it("reads a template trigger from data.nodeType / data.type", () => {
    expect(
      nodeTriggerType({ type: "trigger", data: { nodeType: "list_joined" } })
    ).toBe("list_joined");
    expect(
      nodeTriggerType({ type: "trigger", data: { type: "form_submitted" } })
    ).toBe("form_submitted");
  });

  it("reads a loaded trigger from its own node type", () => {
    expect(nodeTriggerType({ type: "list_joined", data: {} })).toBe(
      "list_joined"
    );
  });

  it("falls back to the generic card when nothing else is recorded", () => {
    expect(nodeTriggerType({ type: "trigger", data: {} })).toBe("trigger");
    expect(nodeTriggerType({ type: "trigger" })).toBe("trigger");
  });
});

describe("resolveTriggerType", () => {
  it("keeps a specific declared type over the data", () => {
    expect(resolveTriggerType("swap_completed", { nodeType: "x" })).toBe(
      "swap_completed"
    );
  });

  it("looks past the generic card key", () => {
    expect(resolveTriggerType("trigger", { nodeType: "list_joined" })).toBe(
      "list_joined"
    );
    expect(resolveTriggerType("", { type: "segment_entered" })).toBe(
      "segment_entered"
    );
  });
});
