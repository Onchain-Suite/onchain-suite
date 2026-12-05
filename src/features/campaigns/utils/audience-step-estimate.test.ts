import { describe, expect, it } from "vitest";

import {
  asCount,
  buildUtmParams,
  countTab,
  getEstimatedRecipientsValue,
  parseWindowOverride,
  pickDisplayedEstimate,
  resolveEveryoneReachable,
} from "./audience-step-estimate";

describe("asCount", () => {
  it("treats non-finite and non-numbers as unknown, never 0", () => {
    expect(asCount(undefined)).toBeNull();
    expect(asCount("3")).toBeNull();
    expect(asCount(Number.NaN)).toBeNull();
    expect(asCount(0)).toBe(0);
  });
});

describe("getEstimatedRecipientsValue", () => {
  it("prefers recipientCount over the legacy fields", () => {
    expect(
      getEstimatedRecipientsValue({
        recipientCount: 5,
        estimatedRecipients: 9,
      } as never)
    ).toBe(5);
    expect(getEstimatedRecipientsValue({ recipients: 2 } as never)).toBe(2);
    expect(getEstimatedRecipientsValue({} as never)).toBeNull();
  });
});

describe("resolveEveryoneReachable", () => {
  const base = {
    allSelected: true,
    isWalletChannel: false,
    estimateBreakdown: null,
    computedPushReachable: null,
    computedEmailReachable: null,
    overview: undefined,
    audienceTotal: null,
  };

  it("reads emailReachable, not totalWallets, for email", () => {
    expect(
      resolveEveryoneReachable({
        ...base,
        estimateBreakdown: { emailReachable: 0, totalWallets: 950 } as never,
      })
    ).toBe(0);
  });

  it("ignores the estimate when Everyone is not the live selection", () => {
    expect(
      resolveEveryoneReachable({
        ...base,
        allSelected: false,
        estimateBreakdown: { emailReachable: 1 } as never,
        computedEmailReachable: 7,
      })
    ).toBe(7);
  });

  it("falls back through overview to the audience total", () => {
    expect(resolveEveryoneReachable({ ...base, audienceTotal: 4 })).toBe(4);
    expect(
      resolveEveryoneReachable({
        ...base,
        isWalletChannel: true,
        overview: { withWallet: 11 },
        audienceTotal: 4,
      })
    ).toBe(11);
  });
});

describe("pickDisplayedEstimate", () => {
  it("uses the server value unless it is 0 against a positive local figure", () => {
    expect(pickDisplayedEstimate(8, 3)).toBe(8);
    expect(pickDisplayedEstimate(0, 3)).toBe(3);
    expect(pickDisplayedEstimate(0, 0)).toBe(0);
    expect(pickDisplayedEstimate(null, 3)).toBe(3);
  });
});

describe("buildUtmParams", () => {
  it("is undefined when tracking is off or nothing is set", () => {
    expect(buildUtmParams(false, { utmSource: "x" })).toBeUndefined();
    expect(buildUtmParams(true, { utmSource: "  " })).toBeUndefined();
  });

  it("trims and maps keys", () => {
    expect(buildUtmParams(true, { utmSource: " a ", utmContent: "c" })).toEqual(
      { source: "a", content: "c" }
    );
  });
});

describe("parseWindowOverride", () => {
  it("accepts integers 1..168 only", () => {
    expect(parseWindowOverride(undefined)).toBeUndefined();
    expect(parseWindowOverride(" 12 ")).toBe(12);
    expect(parseWindowOverride("0")).toBeUndefined();
    expect(parseWindowOverride("169")).toBeUndefined();
    expect(parseWindowOverride("1.5")).toBeUndefined();
    expect(parseWindowOverride("abc")).toBeUndefined();
  });
});

describe("countTab", () => {
  const input = {
    selectedAudiences: ["a", "c"],
    segments: [{ id: "a" }, { id: "b" }] as never,
    lists: [{ id: "c" }] as never,
    tags: [],
    contacts: [],
  };

  it("counts the open tab's items and selections", () => {
    expect(countTab({ ...input, sendTab: "segments" })).toEqual({
      total: 2,
      selected: 1,
    });
    expect(countTab({ ...input, sendTab: "lists" })).toEqual({
      total: 1,
      selected: 1,
    });
    expect(countTab({ ...input, sendTab: "everyone" })).toEqual({
      total: 0,
      selected: 0,
    });
  });
});
