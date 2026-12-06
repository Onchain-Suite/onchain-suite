"use client";

import { useEffect, useRef } from "react";

import { LAST_STEP } from "../constants/onboarding-flow";
import { type OnboardingData } from "../types";
import {
  type OnboardingProgress,
  type OnboardingResume,
  resolveResumeFlowStep,
} from "./use-onboarding-tracking";

interface UseOnboardingFlowResumeParams {
  userId: string | undefined;
  progress: OnboardingProgress | null;
  resume: OnboardingResume | null;
  setStep: (step: number) => void;
  setData: (data: Partial<OnboardingData>) => void;
  onStepChanged: () => void;
}

/**
 * Resumable onboarding: seed the starting step exactly once per mount, then
 * never touch it again - local navigation owns the step after that. The guard
 * is essential: this effect re-runs on every `progress` change (each track
 * event updates it). `plan_selection` resumes at the plan step; anything else
 * starts at the project step, so we only ever move forward to the plan.
 */
export function useOnboardingFlowResume({
  userId,
  progress,
  resume,
  setStep,
  setData,
  onStepChanged,
}: UseOnboardingFlowResumeParams) {
  const appliedRef = useRef(false);

  useEffect(() => {
    if (!userId || appliedRef.current) return;
    if (!progress || progress.is_completed) return;
    appliedRef.current = true;

    const landsOnPlan =
      resume?.status === "in_progress"
        ? resolveResumeFlowStep(resume.step) === 2
        : progress.current_step === "plan_selection";
    if (landsOnPlan) {
      // The plan is always last. The position clamps to the flow, so this lands
      // on the plan whatever the flow's length turns out to be once the
      // profile loads (a contract team's flow is one step longer).
      setStep(LAST_STEP);
      onStepChanged();
    }

    if (progress.step_data && Object.keys(progress.step_data).length > 0) {
      setData(progress.step_data as Partial<OnboardingData>);
    }
  }, [userId, progress, resume, setData, setStep, onStepChanged]);
}
