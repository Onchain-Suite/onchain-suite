import { describe, expect, it } from "vitest";

import { EMPTY_PROFILE, type ProjectProfile } from "../constants/guided";
import { FLOW_VERSION } from "../constants/onboarding-flow";
import {
  projectCompletedEvent,
  stepAdvancedEvent,
  stepStartedEvent,
} from "./onboarding-flow-events";

const PROFILE: ProjectProfile = {
  ...EMPTY_PROFILE,
  name: "Acme",
  website: "acme.xyz",
  sector: "DeFi",
  start: "chain",
};
const FLOW = [
  "project",
  "goal",
  "technical",
  "dns",
  "contract",
  "plan",
] as const;

describe("stepStartedEvent", () => {
  it("keeps the backend step name coarse and the real step in metadata", () => {
    expect(stepStartedEvent("contract")).toEqual({
      stepName: "organization_setup",
      action: "started",
      currentStep: "organization_setup",
      flowVersion: FLOW_VERSION,
      metadata: { guidedStep: "contract" },
    });
  });
  it("reports the plan as plan_selection", () => {
    expect(stepStartedEvent("plan").stepName).toBe("plan_selection");
  });
});

describe("projectCompletedEvent", () => {
  it("reports no contract address when the field is blank or whitespace", () => {
    const e = projectCompletedEvent({
      profile: { ...PROFILE, contract: "   " },
      role: "builder",
      timeSpentSeconds: 4,
    });
    expect(e.stepData?.hasContractAddress).toBe(false);
    expect(e.metadata).toMatchObject({
      guidedStep: "project",
      completionPercentage: 50,
    });
  });
  it("reports a given contract address and carries no email", () => {
    const e = projectCompletedEvent({
      profile: { ...PROFILE, contract: "0xabc" },
      role: "operator",
      timeSpentSeconds: 0,
    });
    expect(e.stepData?.hasContractAddress).toBe(true);
    expect(e.metadata?.role).toBe("operator");
    expect(Object.keys(e.stepData ?? {})).not.toContain("email");
  });
});

describe("stepAdvancedEvent", () => {
  const base = {
    flow: FLOW,
    profile: PROFILE,
    role: "builder" as const,
    contracts: [],
    handoffInvited: false,
    timeSpentSeconds: 3,
  };

  it("completes a mid-flow hop under organization_setup", () => {
    const e = stepAdvancedEvent({ ...base, step: "dns", nextIndex: 4 });
    expect(e).toMatchObject({
      stepName: "organization_setup",
      action: "completed",
    });
    expect(e.metadata).toMatchObject({
      guidedStep: "dns",
      nextGuidedStep: "contract",
    });
  });
  it("flips to plan_selection started when the plan is next", () => {
    const e = stepAdvancedEvent({ ...base, step: "contract", nextIndex: 5 });
    expect(e).toMatchObject({ stepName: "plan_selection", action: "started" });
  });
  it("tolerates a next index past the flow end", () => {
    const e = stepAdvancedEvent({ ...base, step: "contract", nextIndex: 99 });
    expect(e.stepName).toBe("organization_setup");
    expect(e.metadata?.nextGuidedStep).toBeUndefined();
  });
  it("adds the picked-contract count only on the contract step", () => {
    const contract = stepAdvancedEvent({
      ...base,
      step: "contract",
      nextIndex: 5,
      contracts: [{ address: "0xabc", chain: "eth-mainnet" }],
    });
    expect(contract.metadata?.contractsPicked).toBe(1);
    const none = stepAdvancedEvent({ ...base, step: "contract", nextIndex: 5 });
    expect(none.metadata?.contractsPicked).toBe(0);
    const dns = stepAdvancedEvent({ ...base, step: "dns", nextIndex: 4 });
    expect("contractsPicked" in (dns.metadata ?? {})).toBe(false);
  });
  it("adds the goal to metadata and step data only when a goal is set", () => {
    const withGoal = stepAdvancedEvent({
      ...base,
      step: "goal",
      nextIndex: 2,
      profile: { ...PROFILE, goal: "grow" },
    });
    expect(withGoal.metadata?.businessGoal).toBe("grow");
    expect(withGoal.stepData).toEqual({ businessGoal: "grow" });
    const noGoal = stepAdvancedEvent({ ...base, step: "goal", nextIndex: 2 });
    expect(noGoal.stepData).toBeUndefined();
  });
  it("reports whether a developer was invited on the technical step", () => {
    const e = stepAdvancedEvent({
      ...base,
      step: "technical",
      nextIndex: 3,
      handoffInvited: true,
    });
    expect(e.metadata?.handoffInvited).toBe(true);
  });
});
