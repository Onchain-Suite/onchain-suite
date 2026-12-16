import { describe, expect, it } from "vitest";

import {
  activityLine,
  consentModeForSwitch,
  effectiveConsentMode,
  routingTagsError,
  sameRouting,
  toLeadRoutingView,
  toRoutingRule,
} from "./lead-routing";

const rel = () => "3h ago";

describe("lead routing", () => {
  it("reads a rule, with no list and no tags for anything missing", () => {
    expect(toRoutingRule({ listId: "l1", tags: ["a", 2, "b"] })).toEqual({
      listId: "l1",
      tags: ["a", "b"],
    });
    expect(toRoutingRule(null)).toEqual({ listId: null, tags: [] });
    expect(toRoutingRule({ listId: "" })).toEqual({ listId: null, tags: [] });
  });

  it("checks tags against the backend's limits", () => {
    expect(routingTagsError(["vip"])).toBeNull();
    expect(
      routingTagsError(Array.from({ length: 21 }, (_, i) => `t${i}`))
    ).toBe("Up to 20 tags.");
    expect(routingTagsError(["x".repeat(65)])).toMatch(/64 characters/);
  });

  it("compares rules by list and tags", () => {
    expect(
      sameRouting({ listId: null, tags: ["a"] }, { listId: null, tags: ["a"] })
    ).toBe(true);
    expect(
      sameRouting({ listId: "l", tags: ["a"] }, { listId: null, tags: ["a"] })
    ).toBe(false);
  });

  it("says what arrived, in one line", () => {
    expect(activityLine(0, ["lead", "leads"], null, rel)).toBe("No leads yet");
    expect(activityLine(1, ["lead", "leads"], "x", rel)).toBe(
      "1 lead, last 3h ago"
    );
    expect(activityLine(1200, ["booking", "bookings"], null, rel)).toBe(
      "1,200 bookings"
    );
  });
});

describe("consent mode for Acuity and WordPress rules", () => {
  it("reads a rule with its consent mode, unknown modes as null", () => {
    expect(
      toLeadRoutingView({ listId: "s", tags: ["a"], consentMode: "checkbox" })
    ).toEqual({ listId: "s", tags: ["a"], consentMode: "checkbox" });
    expect(toLeadRoutingView({ consentMode: "always" })).toEqual({
      listId: null,
      tags: [],
      consentMode: null,
    });
  });

  it("applies a form's own mode over the default's, else checkbox", () => {
    expect(effectiveConsentMode(null, null)).toBe("checkbox");
    expect(effectiveConsentMode(null, "every_submission")).toBe(
      "every_submission"
    );
    expect(effectiveConsentMode("checkbox", "every_submission")).toBe(
      "checkbox"
    );
  });

  it("writes every_submission or null, and checkbox only to override a sign-up default", () => {
    expect(consentModeForSwitch(true)).toBe("every_submission");
    expect(consentModeForSwitch(false)).toBeNull();
    expect(consentModeForSwitch(false, null)).toBeNull();
    expect(consentModeForSwitch(false, "checkbox")).toBeNull();
    expect(consentModeForSwitch(false, "every_submission")).toBe("checkbox");
    expect(consentModeForSwitch(true, "every_submission")).toBe(
      "every_submission"
    );
  });
});
