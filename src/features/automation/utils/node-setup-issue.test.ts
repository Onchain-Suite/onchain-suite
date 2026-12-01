import { describe, expect, it } from "vitest";

import { nodeSetupIssue } from "./node-setup-issue";

const trigger = (triggerType: string, data: Record<string, unknown> = {}) => ({
  type: "trigger",
  isTrigger: true,
  triggerType,
  data: { triggerType, ...data },
});

describe("nodeSetupIssue: triggers on the contact's data", () => {
  it("never asks an app-event trigger for a contract", () => {
    expect(nodeSetupIssue(trigger("custom_event"))).toBeNull();
    expect(nodeSetupIssue(trigger("sovren_rewards_claimed"))).toBeNull();
  });

  it("checks a field-changed trigger the way the backend does", () => {
    expect(nodeSetupIssue(trigger("field_changed"))?.code).toBe(
      "FIELD_TRIGGER_KEY_MISSING"
    );
    expect(
      nodeSetupIssue(
        trigger("field_changed", { key: "points", op: "crossed_above" })
      )?.code
    ).toBe("FIELD_TRIGGER_VALUE_MISSING");
    expect(
      nodeSetupIssue(
        trigger("field_changed", {
          key: "points",
          op: "crossed_above",
          value: 1000,
        })
      )
    ).toBeNull();
  });
});

describe("nodeSetupIssue: waits", () => {
  it("holds a wait-until-event with no event", () => {
    expect(
      nodeSetupIssue({
        type: "wait",
        isTrigger: false,
        data: { mode: "until_event", seconds: 3600 },
      })?.code
    ).toBe("WAIT_EVENT_MISSING");
  });

  it("holds a wait past its ceiling", () => {
    expect(
      nodeSetupIssue({
        type: "wait",
        isTrigger: false,
        data: { mode: "until_event", waitFor: "x", seconds: 100 * 86_400 },
      })?.code
    ).toBe("WAIT_DURATION_TOO_LONG");
  });
});
