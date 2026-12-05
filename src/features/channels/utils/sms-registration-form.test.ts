import { describe, expect, it } from "vitest";

import { EMPTY_SUBMISSION } from "../constants/sms-registration";
import {
  patchSection,
  toSubmissionBody,
  withRegion,
  withSample,
  withSampleAdded,
} from "./sms-registration-form";

describe("sms registration form helpers", () => {
  it("patches one section without touching the rest", () => {
    const next = patchSection(EMPTY_SUBMISSION, "business", { name: "Acme" });
    expect(next.business.name).toBe("Acme");
    expect(next.business.type).toBe(EMPTY_SUBMISSION.business.type);
    expect(next.address).toBe(EMPTY_SUBMISSION.address);
  });

  it("adds and removes regions", () => {
    const added = withRegion(EMPTY_SUBMISSION, "EUROPE", true);
    expect(added.business.regions).toEqual(["USA_AND_CANADA", "EUROPE"]);
    const removed = withRegion(added, "USA_AND_CANADA", false);
    expect(removed.business.regions).toEqual(["EUROPE"]);
  });

  it("edits and appends samples", () => {
    const edited = withSample(EMPTY_SUBMISSION, 1, "hello");
    expect(edited.campaign.samples).toEqual(["", "hello"]);
    expect(withSampleAdded(edited).campaign.samples).toEqual(["", "hello", ""]);
  });

  it("upper-cases the country and drops blank samples", () => {
    const body = toSubmissionBody({
      ...EMPTY_SUBMISSION,
      address: { ...EMPTY_SUBMISSION.address, country: "us" },
      campaign: { ...EMPTY_SUBMISSION.campaign, samples: [" a ", "  ", "b"] },
    });
    expect(body.address.country).toBe("US");
    expect(body.campaign.samples).toEqual(["a", "b"]);
  });
});

describe("sms registration form helpers, edge cases", () => {
  it("never mutates the input form", () => {
    const snapshot = JSON.stringify(EMPTY_SUBMISSION);
    patchSection(EMPTY_SUBMISSION, "campaign", { description: "x" });
    withRegion(EMPTY_SUBMISSION, "ASIA", true);
    withSample(EMPTY_SUBMISSION, 0, "x");
    withSampleAdded(EMPTY_SUBMISSION);
    expect(JSON.stringify(EMPTY_SUBMISSION)).toBe(snapshot);
  });

  it("removing an absent region and editing an out-of-range sample are no-ops", () => {
    expect(
      withRegion(EMPTY_SUBMISSION, "ASIA", false).business.regions
    ).toEqual(["USA_AND_CANADA"]);
    expect(withSample(EMPTY_SUBMISSION, 9, "x").campaign.samples).toEqual([
      "",
      "",
    ]);
  });

  it("an empty patch keeps the section equal", () => {
    expect(patchSection(EMPTY_SUBMISSION, "address", {}).address).toEqual(
      EMPTY_SUBMISSION.address
    );
  });

  it("submits an empty sample list when all are blank", () => {
    expect(toSubmissionBody(EMPTY_SUBMISSION).campaign.samples).toEqual([]);
  });

  it("keeps an already upper-case country", () => {
    expect(toSubmissionBody(EMPTY_SUBMISSION).address.country).toBe("US");
  });
});
