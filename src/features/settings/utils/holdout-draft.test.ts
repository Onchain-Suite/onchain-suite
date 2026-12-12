import { describe, expect, it } from "vitest";

import {
  draftFromPolicy,
  draftToUpdateBody,
  EMPTY_HOLDOUT_DRAFT,
  formatRotatedAt,
  holdoutBadgeLabel,
  isDraftDirty,
  isValidPct,
  showsPctError,
} from "./holdout-draft";
import type { HoldoutPolicy } from "@/settings/holdout.service";

const policy = (over: Partial<HoldoutPolicy> = {}): HoldoutPolicy => ({
  campaignPct: 10,
  globalPct: 5,
  globalEnabled: false,
  rotatedAt: "2026-01-05T00:00:00.000Z",
  singleCampaignFloor: 1000,
  ...over,
});

describe("isValidPct", () => {
  it.each(["0", "100", "50", "0.5"])("accepts %j", (raw) => {
    expect(isValidPct(raw)).toBe(true);
  });

  // A blank field is not a typed 0: it must block Save, not turn holdout off.
  it.each(["-1", "101", "abc", "1e999", "NaN", "Infinity", "", "  "])(
    "rejects %j",
    (raw) => {
      expect(isValidPct(raw)).toBe(false);
    }
  );
});

describe("showsPctError", () => {
  it("shows for invalid text, blank included", () => {
    expect(showsPctError("101")).toBe(true);
    expect(showsPctError("abc")).toBe(true);
    expect(showsPctError("")).toBe(true);
    expect(showsPctError("   ")).toBe(true);
  });

  it("stays quiet for valid text, including a typed 0", () => {
    expect(showsPctError("0")).toBe(false);
    expect(showsPctError("100")).toBe(false);
  });
});

describe("formatRotatedAt", () => {
  it("formats a real date", () => {
    expect(formatRotatedAt("2026-01-05T12:00:00.000Z")).toMatch(/2026/);
  });

  it.each(["", "not a date", "1970-01-01T00:00:00.000Z"])(
    "reads %j as never rotated",
    (iso) => {
      expect(formatRotatedAt(iso)).toBeNull();
    }
  );
});

describe("draftFromPolicy", () => {
  it("keeps a real 0 as the text 0", () => {
    expect(draftFromPolicy(policy({ campaignPct: 0, globalPct: 0 }))).toEqual({
      campaignPct: "0",
      globalPct: "0",
      globalEnabled: false,
    });
  });
});

describe("isDraftDirty", () => {
  it("is false without a saved policy", () => {
    expect(isDraftDirty(undefined, EMPTY_HOLDOUT_DRAFT)).toBe(false);
  });

  it("is false for the policy's own draft", () => {
    expect(isDraftDirty(policy(), draftFromPolicy(policy()))).toBe(false);
  });

  it("is false for the same number typed differently", () => {
    const draft = { ...draftFromPolicy(policy()), campaignPct: "10.0" };
    expect(isDraftDirty(policy(), draft)).toBe(false);
  });

  it.each([{ campaignPct: "11" }, { globalEnabled: true }])(
    "is true when %j changes",
    (change) => {
      expect(
        isDraftDirty(policy(), { ...draftFromPolicy(policy()), ...change })
      ).toBe(true);
    }
  );

  // The global percentage only counts while its control is on (it is hidden
  // otherwise, and the save leaves it out). Changed from the old case that
  // expected dirty for a globalPct edit while the control was off.
  it("is true when the global pct changes while its control is on", () => {
    const on = policy({ globalEnabled: true });
    expect(isDraftDirty(on, { ...draftFromPolicy(on), globalPct: "6" })).toBe(
      true
    );
  });

  it("ignores the global pct while its control is off", () => {
    const draft = { ...draftFromPolicy(policy()), globalPct: "6" };
    expect(isDraftDirty(policy(), draft)).toBe(false);
  });

  it("is not dirty after clearing the global pct and turning it off", () => {
    const draft = { ...draftFromPolicy(policy()), globalPct: "" };
    expect(isDraftDirty(policy(), draft)).toBe(false);
  });

  it("ignores a blank (invalid) global pct even while the control is on", () => {
    const on = policy({ globalEnabled: true });
    expect(isDraftDirty(on, { ...draftFromPolicy(on), globalPct: "" })).toBe(
      false
    );
  });
});

describe("draftToUpdateBody", () => {
  it("sends numbers, and a typed 0 stays 0", () => {
    expect(
      draftToUpdateBody({
        campaignPct: "0",
        globalPct: "5",
        globalEnabled: true,
      })
    ).toEqual({ campaignPct: 0, globalPct: 5, globalEnabled: true });
  });

  it("leaves out a blank percentage rather than sending 0", () => {
    expect(
      draftToUpdateBody({
        campaignPct: "7",
        globalPct: "",
        globalEnabled: false,
      }).globalPct
    ).toBeUndefined();
  });
});

describe("holdoutBadgeLabel", () => {
  it("says Off when no control group is active", () => {
    expect(holdoutBadgeLabel(policy({ campaignPct: 0 }))).toBe("Off");
  });

  it("keeps 0% when the global control is on", () => {
    expect(
      holdoutBadgeLabel(policy({ campaignPct: 0, globalEnabled: true }))
    ).toBe("0% per campaign");
  });

  it("shows the campaign percentage", () => {
    expect(holdoutBadgeLabel(policy())).toBe("10% per campaign");
  });
});
