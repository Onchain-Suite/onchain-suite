import {
  type OnboardingContract,
  type ProjectProfile,
  type Role,
  type StepId,
} from "../constants/guided";
import {
  FLOW_VERSION,
  PROJECT_STEP_COMPLETION_PERCENTAGE,
} from "../constants/onboarding-flow";
import { type TrackStepParams } from "../hooks/use-onboarding-tracking";
import { coarseStepName } from "./onboarding-flow-steps";
import { sectorGroupOf } from "./sector";

/** A step coming on screen: coarse backend name, real granularity in metadata. */
export function stepStartedEvent(step: StepId): TrackStepParams {
  const coarse = coarseStepName(step);
  return {
    stepName: coarse,
    action: "started",
    currentStep: coarse,
    flowVersion: FLOW_VERSION,
    metadata: { guidedStep: step },
  };
}

export interface ProjectCompletedInput {
  profile: ProjectProfile;
  role: Role;
  timeSpentSeconds: number;
}

/** The project step finishing (the workspace now exists). */
export function projectCompletedEvent(
  input: ProjectCompletedInput
): TrackStepParams {
  const { profile, role, timeSpentSeconds } = input;
  return {
    stepName: "organization_setup",
    action: "completed",
    timeSpentSeconds,
    currentStep: "organization_setup",
    stepData: {
      organizationName: profile.name,
      websiteUrl: profile.website,
      sector: profile.sector,
      sectorType: sectorGroupOf(profile.sector),
      hasContractAddress: profile.contract.trim().length > 0,
      startPath: profile.start,
    },
    flowVersion: FLOW_VERSION,
    // guidedStep + role give the richer funnel its granularity while the
    // backend's step name stays one of its two known values.
    metadata: {
      completionPercentage: PROJECT_STEP_COMPLETION_PERCENTAGE,
      guidedStep: "project",
      role,
      sectorType: sectorGroupOf(profile.sector),
    },
  };
}

export interface StepAdvancedInput {
  step: StepId;
  flow: readonly StepId[];
  nextIndex: number;
  profile: ProjectProfile;
  role: Role;
  contracts: readonly OnboardingContract[];
  handoffInvited: boolean;
  timeSpentSeconds: number;
}

/** Leaving technical / dns / contract / goal; entering the plan flips the step name. */
export function stepAdvancedEvent(input: StepAdvancedInput): TrackStepParams {
  const { step, flow, nextIndex, profile, role, contracts } = input;
  const nextStep = flow[nextIndex];
  const enteringPlan = nextStep === "plan";
  const coarse = enteringPlan ? "plan_selection" : "organization_setup";
  return {
    stepName: coarse,
    action: enteringPlan ? "started" : "completed",
    timeSpentSeconds: input.timeSpentSeconds,
    currentStep: coarse,
    flowVersion: FLOW_VERSION,
    metadata: {
      guidedStep: step,
      nextGuidedStep: nextStep,
      role,
      ...(step === "contract" ? { contractsPicked: contracts.length } : {}),
      ...(step === "goal" ? { businessGoal: profile.goal } : {}),
      ...(step === "technical" ? { handoffInvited: input.handoffInvited } : {}),
    },
    // In step data too, so the backend's goal segment is set at this step
    // rather than only at completion.
    ...(step === "goal" && profile.goal
      ? { stepData: { businessGoal: profile.goal } }
      : {}),
  };
}
