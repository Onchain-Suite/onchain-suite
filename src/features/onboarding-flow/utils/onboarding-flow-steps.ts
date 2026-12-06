import {
  isStartPath,
  type ProjectProfile,
  type StepId,
} from "../constants/guided";
import { type OnboardingData } from "../types";
import { type Classified } from "./contract-input";

/** The backend only knows two step names; the guided flow collapses onto them. */
export type CoarseStepName = "organization_setup" | "plan_selection";

export function coarseStepName(step: StepId): CoarseStepName {
  return step === "plan" ? "plan_selection" : "organization_setup";
}

/** Persisted step is 1-based and may overshoot; clamp it to the flow. */
export function clampStepIndex(
  persistedStep: number | undefined | null,
  flowLength: number
): number {
  return Math.max(0, Math.min((persistedStep ?? 1) - 1, flowLength - 1));
}

/** True when the footer button reads "Skip for now". */
export function isSkippingStep(step: StepId, contractCount: number): boolean {
  return step === "dns" || (step === "contract" && contractCount === 0);
}

export interface ContinueGateInput {
  step: StepId;
  busy: boolean;
  projectReady: boolean;
  hasGoal: boolean;
}

export function isContinueDisabled(input: ContinueGateInput): boolean {
  return (
    input.busy ||
    (input.step === "project" && !input.projectReady) ||
    (input.step === "goal" && !input.hasGoal)
  );
}

/** Whole seconds between two instants, never negative. */
export function secondsBetween(startMs: number, endMs: number): number {
  return Math.max(0, Math.floor((endMs - startMs) / 1000));
}

/** Whether persisted answers carry anything worth seeding the profile from. */
export function hasSeedableAnswers(data: Partial<OnboardingData>): boolean {
  return [data.organizationName, data.websiteUrl, data.sector].some(
    (v) => typeof v === "string" && v.length > 0
  );
}

/** Overlay the restored answers on a profile; absent answers keep the profile. */
export function seedProfile(
  p: ProjectProfile,
  data: Partial<OnboardingData>
): ProjectProfile {
  return {
    ...p,
    firstName: data.firstName ?? p.firstName,
    name: data.organizationName ?? p.name,
    website: data.websiteUrl ?? p.website,
    sector: data.sector ?? p.sector,
    description: data.description ?? p.description,
    start: isStartPath(data.startPath) ? data.startPath : p.start,
    goal: data.businessGoal ?? p.goal,
  };
}

/** The slice of the profile that is persisted between reloads. */
export function profileToPersisted(p: ProjectProfile): Partial<OnboardingData> {
  return {
    firstName: p.firstName,
    organizationName: p.name,
    websiteUrl: p.website,
    sector: p.sector,
    description: p.description,
    startPath: p.start === "" ? undefined : p.start,
    businessGoal: p.goal === "" ? undefined : p.goal,
  };
}

/** The label Cerebra echoes for a typed contract, or null when none applies. */
export function contractLabelFor(guess: Classified): string | null {
  return guess.form === "empty" || guess.form === "unknown"
    ? null
    : guess.label;
}
