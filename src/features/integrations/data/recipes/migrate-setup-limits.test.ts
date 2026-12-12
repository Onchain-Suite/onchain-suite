import { describe, expect, it } from "vitest";

import { setupLimitsFor } from "./migrate-setup-limits";

describe("setupLimitsFor", () => {
  it("names the sources whose setup cannot do everything yet", () => {
    expect(setupLimitsFor("braze")).toEqual({
      preview: "none",
      fieldMap: false,
    });
    expect(setupLimitsFor("iterable")).toEqual({
      preview: "needs-selection",
      fieldMap: false,
    });
    expect(setupLimitsFor("customerio").fieldMap).toBe(false);
  });

  it("gives every other source the full setup", () => {
    for (const id of ["mailchimp", "klaviyo", "hubspot", "kit"]) {
      expect(setupLimitsFor(id)).toEqual({ preview: "full", fieldMap: true });
    }
  });
});
