import { describe, expect, it } from "vitest";

import {
  domainSummaryExclusions,
  primaryEmailKindFigures,
  readEmailKinds,
  secondaryEmailKindFigures,
} from "./email-kinds";

const KINDS = {
  company: 41,
  personal: 1200,
  disposable: 3,
  wallet_placeholder: 57,
  invalid: 2,
  unknown: 1,
  total: 1304,
};

describe("readEmailKinds", () => {
  it("reads the counts the backend serves", () => {
    expect(readEmailKinds(KINDS)).toEqual(KINDS);
  });

  it("is null for null, absent or malformed, never zeros", () => {
    expect(readEmailKinds(null)).toBeNull();
    expect(readEmailKinds(undefined)).toBeNull();
    expect(readEmailKinds({ ...KINDS, company: "41" })).toBeNull();
    expect(readEmailKinds({ ...KINDS, personal: Number.NaN })).toBeNull();
    expect(readEmailKinds({ ...KINDS, invalid: -1 })).toBeNull();
  });

  it("keeps real zeros and derives a missing total", () => {
    const zeros = {
      company: 0,
      personal: 0,
      disposable: 0,
      wallet_placeholder: 0,
      invalid: 0,
      unknown: 0,
    };
    expect(readEmailKinds(zeros)).toEqual({ ...zeros, total: 0 });
  });
});

describe("email kind figures", () => {
  it("formats numbers when the counts came back", () => {
    expect(primaryEmailKindFigures(KINDS).map((f) => f.value)).toEqual([
      "41",
      (1200).toLocaleString(),
    ]);
    expect(secondaryEmailKindFigures(KINDS).map((f) => f.value)).toEqual([
      "3",
      "57",
      "2",
      "1",
    ]);
  });

  it("has no value for any figure when the counts are null", () => {
    const all = [
      ...primaryEmailKindFigures(null),
      ...secondaryEmailKindFigures(null),
    ];
    expect(all).toHaveLength(6);
    expect(all.every((f) => f.value === null)).toBe(true);
  });
});

describe("domainSummaryExclusions", () => {
  const base = {
    totalContacts: 1000,
    withEmail: 700,
    companyDomain: 420,
    consumerDomain: 280,
  };

  it("is null on an older backend with no byKind", () => {
    expect(domainSummaryExclusions(base)).toBeNull();
    expect(domainSummaryExclusions(undefined)).toBeNull();
  });

  it("names what the split leaves out", () => {
    expect(
      domainSummaryExclusions({
        ...base,
        byKind: {
          company: 420,
          personal: 250,
          disposable: 30,
          wallet_placeholder: 290,
          invalid: 10,
          unknown: 0,
        },
        classifiedOnTheFly: 0,
      })
    ).toBe("Not counted: 290 wallet-only, 10 invalid.");
  });
});
