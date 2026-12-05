"use client";

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import { useEffect, useRef, useState } from "react";

export interface WizardStepState {
  currentStep: number;
  setCurrentStep: Dispatch<SetStateAction<number>>;
  /** Always the latest step, for callbacks that must not close over it. */
  currentStepRef: MutableRefObject<number>;
}

/** The wizard's current step, re-synced when the URL's `?step=` changes. */
export function useWizardStep(initialStep: number): WizardStepState {
  const [currentStep, setCurrentStep] = useState(initialStep);
  const currentStepRef = useRef<number>(currentStep);

  useEffect(() => {
    setCurrentStep(initialStep);
  }, [initialStep]);

  useEffect(() => {
    currentStepRef.current = currentStep;
  }, [currentStep]);

  return { currentStep, setCurrentStep, currentStepRef };
}
