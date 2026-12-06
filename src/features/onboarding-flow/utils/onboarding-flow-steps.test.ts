import { describe, expect, it } from "vitest";

import { EMPTY_PROFILE, type ProjectProfile } from "../constants/guided";
import { classify } from "./contract-input";
import {
  clampStepIndex,
  coarseStepName,
  contractLabelFor,
  hasSeedableAnswers,
  isContinueDisabled,
  isSkippingStep,
  profileToPersisted,
  secondsBetween,
  seedProfile,
} from "./onboarding-flow-steps";

const READY: ProjectProfile = {
  ...EMPTY_PROFILE,
  firstName: "Ada",
  name: "Acme",
  website: "acme.xyz",
  start: "chain",
  sector: "DeFi",
};

describe("clampStepIndex", () => {
  it("is zero-based from the 1-based persisted step", () => {
    expect(clampStepIndex(3, 6)).toBe(2);
  });
  it("defaults to the first step when nothing is persisted", () => {
    expect(clampStepIndex(undefined, 6)).toBe(0);
    expect(clampStepIndex(null, 6)).toBe(0);
  });
  it("clamps an out-of-range step to the last step (the plan)", () => {
    expect(clampStepIndex(99, 6)).toBe(5);
    expect(clampStepIndex(99, 5)).toBe(4);
  });
  it("clamps zero and negative steps to the first step", () => {
    expect(clampStepIndex(0, 6)).toBe(0);
    expect(clampStepIndex(-4, 6)).toBe(0);
  });
});

describe("coarseStepName", () => {
  it("maps only the plan to plan_selection", () => {
    expect(coarseStepName("plan")).toBe("plan_selection");
    for (const s of [
      "project",
      "goal",
      "technical",
      "dns",
      "contract",
    ] as const) {
      expect(coarseStepName(s)).toBe("organization_setup");
    }
  });
});

describe("isSkippingStep", () => {
  it("skips dns always", () => {
    expect(isSkippingStep("dns", 3)).toBe(true);
  });
  it("skips the contract step only when no contract was given", () => {
    expect(isSkippingStep("contract", 0)).toBe(true);
    expect(isSkippingStep("contract", 1)).toBe(false);
  });
  it("never skips the other steps", () => {
    expect(isSkippingStep("project", 0)).toBe(false);
    expect(isSkippingStep("plan", 0)).toBe(false);
  });
});

describe("isContinueDisabled", () => {
  const base = {
    step: "technical",
    busy: false,
    projectReady: false,
    hasGoal: false,
  } as const;
  it("disables while busy on any step", () => {
    expect(isContinueDisabled({ ...base, busy: true })).toBe(true);
  });
  it("gates the project step on a ready profile, not on an email", () => {
    // The profile has no email field at all: a wallet-only owner can proceed.
    expect(
      isContinueDisabled({ ...base, step: "project", projectReady: false })
    ).toBe(true);
    expect(
      isContinueDisabled({ ...base, step: "project", projectReady: true })
    ).toBe(false);
  });
  it("gates the goal step on a chosen goal", () => {
    expect(isContinueDisabled({ ...base, step: "goal" })).toBe(true);
    expect(isContinueDisabled({ ...base, step: "goal", hasGoal: true })).toBe(
      false
    );
  });
  it("does not gate technical, dns or contract", () => {
    for (const step of ["technical", "dns", "contract"] as const) {
      expect(isContinueDisabled({ ...base, step })).toBe(false);
    }
  });
});

describe("secondsBetween", () => {
  it("floors to whole seconds", () => {
    expect(secondsBetween(0, 2999)).toBe(2);
  });
  it("never goes negative when the clock runs backwards", () => {
    expect(secondsBetween(5000, 1000)).toBe(0);
  });
});

describe("hasSeedableAnswers", () => {
  it("is false for empty or unrelated data", () => {
    expect(hasSeedableAnswers({})).toBe(false);
    expect(hasSeedableAnswers({ organizationName: "", websiteUrl: "" })).toBe(
      false
    );
    expect(hasSeedableAnswers({ selectedPlan: "pro" })).toBe(false);
  });
  it("is true when a name, website or sector exists", () => {
    expect(hasSeedableAnswers({ organizationName: "Acme" })).toBe(true);
    expect(hasSeedableAnswers({ websiteUrl: "acme.xyz" })).toBe(true);
    expect(hasSeedableAnswers({ sector: "DeFi" })).toBe(true);
  });
});

describe("seedProfile", () => {
  it("keeps the profile where answers are missing", () => {
    expect(seedProfile(READY, {})).toEqual(READY);
  });
  it("overlays restored answers", () => {
    const seeded = seedProfile(EMPTY_PROFILE, {
      firstName: "Ada",
      organizationName: "Acme",
      websiteUrl: "acme.xyz",
      sector: "DeFi",
      startPath: "chain",
      businessGoal: "grow",
    });
    expect(seeded).toMatchObject({
      firstName: "Ada",
      name: "Acme",
      website: "acme.xyz",
      sector: "DeFi",
      start: "chain",
      goal: "grow",
    });
  });
  it("ignores an unknown start path", () => {
    const seeded = seedProfile(READY, { startPath: "bogus" });
    expect(seeded.start).toBe("chain");
  });
});

describe("profileToPersisted", () => {
  it("drops empty start and goal so they stay unanswered", () => {
    const persisted = profileToPersisted(EMPTY_PROFILE);
    expect(persisted.startPath).toBeUndefined();
    expect(persisted.businessGoal).toBeUndefined();
  });
  it("carries no email or contact channel", () => {
    expect(Object.keys(profileToPersisted(READY))).not.toContain("email");
  });
});

describe("contractLabelFor", () => {
  it("is null for an empty input", () => {
    expect(contractLabelFor(classify("   "))).toBeNull();
  });
  it("is null for an input nothing recognises", () => {
    const guess = classify("!!! not a thing !!!");
    expect(guess.form).toBe("unknown");
    expect(contractLabelFor(guess)).toBeNull();
  });
  it("echoes the label for a recognised address", () => {
    const guess = classify(`0x${"a".repeat(40)}`);
    expect(contractLabelFor(guess)).toBe(guess.label);
  });
});
