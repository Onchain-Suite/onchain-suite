"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { cerebraLine } from "../constants/cerebra-lines";
import {
  EMPTY_PROFILE,
  flowFor,
  isStartPath,
  type ManualContractDraft,
  profileReady,
  type ProjectProfile,
  type Role,
  type StepId,
} from "../constants/guided";
import { type OnboardingData } from "../types";
import { classify } from "../utils/contract-input";
import { stepStartedEvent } from "../utils/onboarding-flow-events";
import {
  clampStepIndex,
  coarseStepName,
  contractLabelFor,
  hasSeedableAnswers,
  isContinueDisabled,
  isSkippingStep,
  profileToPersisted,
  seedProfile,
} from "../utils/onboarding-flow-steps";
import { useCreateOrganization } from "./use-create-organization";
import { useOnboardingContracts } from "./use-onboarding-contracts";
import { useOnboardingFlowAdvance } from "./use-onboarding-flow-advance";
import { useOnboardingFlowComplete } from "./use-onboarding-flow-complete";
import { useOnboardingFlowResume } from "./use-onboarding-flow-resume";
import { useOnboardingFlowSession } from "./use-onboarding-flow-session";
import { useOnboardingPersistence } from "./use-onboarding-persistence";
import { useOnboardingTracking } from "./use-onboarding-tracking";
import { useStartIndexing } from "./use-start-indexing";
import { useOnboardingAbandonment } from "@/onboarding";

/**
 * State and handlers of the guided onboarding. The persisted step (URL
 * ?step= + localStorage) is the single source of the guided position, so a
 * reload or re-mount restores the exact step.
 */
export function useOnboardingFlow() {
  const { user, handoffMode, push } = useOnboardingFlowSession();

  const {
    data: formData,
    step: persistedStep,
    setStep,
    setData,
  } = useOnboardingPersistence<OnboardingData>(user?.id);

  const { progress, resume, trackStep, completeOnboarding } =
    useOnboardingTracking();
  const createOrganization = useCreateOrganization();

  // The guided flow branches on who sets up the technical side (Section 0.5).
  const [role, setRole] = useState<Role>("builder");
  const [profile, setProfile] = useState<ProjectProfile>(EMPTY_PROFILE);
  const [stepStartedAtMs, setStepStartedAtMs] = useState<number>(Date.now());
  // The developer invited from the technical step, so the DNS step can say the
  // records travel with that invite.
  const [handoffSentTo, setHandoffSentTo] = useState<string | null>(null);
  // A contract entered by hand on the contract step (when auto-find misses).
  const [manual, setManual] = useState<ManualContractDraft | null>(null);

  // Before the profile is seeded from storage, fall back to the saved answer,
  // so the flow has its real length from the start.
  const flow = flowFor(
    role,
    profile.start || (isStartPath(formData.startPath) ? formData.startPath : "")
  );
  const stepIndex = clampStepIndex(persistedStep, flow.length);
  const at: StepId = flow[Math.min(stepIndex, flow.length - 1)];

  // Handing the technical setup over drops the contract step, so anything added
  // before switching must not linger into completion.
  const chooseRole = useCallback((r: Role) => {
    setRole(r);
    if (r === "operator") setManual(null);
  }, []);

  // The one contract the backend indexes (see use-onboarding-contracts).
  const allContracts = useOnboardingContracts(profile, manual);
  const startIndexing = useStartIndexing();
  // The contract's chain lives in one place, the profile, whichever step set it.
  const setContractChain = useCallback(
    (chain: string | null) =>
      setProfile((p) => ({ ...p, chains: chain ? [chain] : [] })),
    []
  );
  const setGoal = useCallback(
    (goal: string) => setProfile((p) => ({ ...p, goal })),
    []
  );
  const setContract = useCallback(
    (contract: string) => setProfile((p) => ({ ...p, contract })),
    []
  );

  // Report wizard time for protocols that leave before finishing.
  const { markCompleted } = useOnboardingAbandonment({
    enabled: Boolean(user?.id),
    startedAtMs: stepStartedAtMs,
    stepName: coarseStepName(at),
  });

  // Seed the project profile from whatever the persistence/resume layer
  // restored, exactly once.
  const seededRef = useRef(false);
  useEffect(() => {
    if (seededRef.current || !hasSeedableAnswers(formData)) return;
    seededRef.current = true;
    setProfile((p) => seedProfile(p, formData));
  }, [formData]);

  const persistProfile = useCallback(
    (p: ProjectProfile) => setData(profileToPersisted(p)),
    [setData]
  );

  const markStepStarted = useCallback(() => setStepStartedAtMs(Date.now()), []);
  const goToIndex = (next: number) => {
    setStep(Math.max(1, next + 1));
    markStepStarted();
  };

  useOnboardingFlowResume({
    userId: user?.id,
    progress,
    resume,
    setStep,
    setData,
    onStepChanged: markStepStarted,
  });

  // Each guided step logs a "started" event when it comes on screen.
  useEffect(() => {
    if (!user?.id) return;
    trackStep(stepStartedEvent(at)).catch(() => {});
  }, [user?.id, at, trackStep]);

  const { busy, handleContinue } = useOnboardingFlowAdvance({
    userId: user?.id,
    step: at,
    flow,
    stepIndex,
    stepStartedAtMs,
    profile,
    role,
    contracts: allContracts,
    handoffInvited: Boolean(handoffSentTo),
    trackStep,
    createOrganization,
    startIndexing,
    persistProfile,
    goToIndex,
  });

  const completeFlow = useOnboardingFlowComplete({
    userId: user?.id,
    formData,
    profile,
    role,
    handoffInvited: Boolean(handoffSentTo),
    contracts: allContracts,
    markCompleted,
    completeOnboarding,
    startIndexing,
    push,
  });

  const onContinue = useStableCallback(handleContinue);
  const onBack = useStableCallback(() => {
    if (stepIndex > 0) goToIndex(stepIndex - 1);
  });
  const onPlanCompleted = useStableCallback((plan: string) =>
    completeFlow({ selectedPlan: plan })
  );

  const ready = profileReady(profile);
  const cerebraSays = useMemo(() => {
    const guess = classify(profile.contract);
    return cerebraLine({
      step: at,
      profile,
      contractLabel: contractLabelFor(guess),
      role,
      handoffTo: handoffSentTo,
      picked: allContracts[0]?.name ?? null,
    });
  }, [at, profile, role, handoffSentTo, allContracts]);

  return {
    handoffMode,
    at,
    flow,
    stepIndex,
    profile,
    role,
    manual,
    handoffSentTo,
    busy,
    skipping: isSkippingStep(at, allContracts.length),
    continueDisabled: isContinueDisabled({
      step: at,
      busy,
      projectReady: ready,
      hasGoal: Boolean(profile.goal),
    }),
    cheer: at === "project" && ready,
    cerebraSays,
    setProfile,
    setGoal,
    setContract,
    setContractChain,
    setManual,
    setHandoffSentTo,
    chooseRole,
    onContinue,
    onBack,
    onPlanCompleted,
  };
}
