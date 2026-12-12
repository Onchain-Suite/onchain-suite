import { describe, expect, it } from "vitest";

import { resolveSectionAction } from "./section-deep-link";

describe("resolveSectionAction", () => {
  it("scrolls to the known cards", () => {
    expect(resolveSectionAction("contracts")).toEqual({
      type: "scroll",
      id: "contracts",
    });
    expect(resolveSectionAction("sender-addresses")).toEqual({
      type: "scroll",
      id: "sender-addresses",
    });
  });

  it("sends the moved sender-verification link to the email channel", () => {
    expect(resolveSectionAction("sender-verification")).toEqual({
      type: "redirect-to-email-channel",
    });
  });

  it.each([null, "", "billing", "Contracts", " contracts"])(
    "ignores %j",
    (section) => {
      expect(resolveSectionAction(section)).toBeNull();
    }
  );
});
