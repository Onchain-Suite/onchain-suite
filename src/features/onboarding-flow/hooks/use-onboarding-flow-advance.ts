"use client";

import { useRef, useState } from "react";

import {
  type OnboardingContract,
  profileReady,
  type ProjectProfile,
  type Role,
  type StepId,
} from "../constants/guided";
import { INDEXING_START_WAIT_MS, settleWithin } from "../utils/indexing-start";
import {
  projectCompletedEvent,
  stepAdvancedEvent,
} from "../utils/onboarding-flow-events";
import { secondsBetween } from "../utils/onboarding-flow-steps";
import { type CreateOrganizationInput } from "./use-create-organization";
import { type TrackStepParams } from "./use-onboarding-tracking";
import { answersService, type SetWorkspaceAnswersBody } from "@/onboarding";

/** Best-effort: the wizard never stops because an answer could not be saved. */
const saveWorkspaceAnswers = (
  answers: Omit<SetWorkspaceAnswersBody, "source">
) => {
  answersService
    .set({ ...answers, source: "onboarding" })
    .catch(() => undefined);
};

interface UseOnboardingFlowAdvanceParams {
  userId: string | undefined;
  step: StepId;
  flow: StepId[];
  stepIndex: number;
  stepStartedAtMs: number;
  profile: ProjectProfile;
  role: Role;
  contracts: OnboardingContract[];
  handoffInvited: boolean;
  trackStep: (payload: TrackStepParams) => Promise<void>;
  createOrganization: (input: CreateOrganizationInput) => Promise<boolean>;
  startIndexing: (contracts: OnboardingContract[]) => Promise<void>;
  persistProfile: (profile: ProjectProfile) => void;
  goToIndex: (index: number) => void;
}

/** Continue: the project step creates the workspace; every other hop is tracked. */
export function useOnboardingFlowAdvance(p: UseOnboardingFlowAdvanceParams) {
  const [busy, setBusy] = useState(false);
  // The org is created on leaving the project step; guard against a repeat if
  // the user steps back into it and forward again.
  const orgCreatedRef = useRef(false);

  const handleContinue = async () => {
    const timeSpentSeconds = secondsBetween(p.stepStartedAtMs, Date.now());

    if (p.step === "project") {
      if (!profileReady(p.profile) || busy) return;
      p.persistProfile(p.profile);

      if (!orgCreatedRef.current) {
        setBusy(true);
        const ok = await p.createOrganization({
          name: p.profile.name,
          websiteUrl: p.profile.website,
          description: p.profile.description,
        });
        setBusy(false);
        if (!ok) return;
        orgCreatedRef.current = true;
        // The workspace exists, so a contract given on this step starts
        // indexing now rather than after the plan. Settled (briefly) before
        // the step is tracked: both write the same progress record.
        await settleWithin(
          p.startIndexing(p.contracts),
          INDEXING_START_WAIT_MS
        );
        // Save what it starts from on the workspace, so Home has it on any
        // device and a drop-off later still leaves the answer.
        if (p.profile.start) {
          saveWorkspaceAnswers({ startPath: p.profile.start });
        }
        if (p.userId) {
          p.trackStep(
            projectCompletedEvent({
              profile: p.profile,
              role: p.role,
              timeSpentSeconds,
            })
          ).catch(() => {});
        }
      }
      p.goToIndex(p.stepIndex + 1);
      return;
    }

    // technical / dns / contract: nothing here blocks. Each hop is tracked
    // so drop-off per guided step is visible.
    const next = p.stepIndex + 1;
    if (p.step === "contract") {
      await settleWithin(p.startIndexing(p.contracts), INDEXING_START_WAIT_MS);
    }
    if (p.step === "goal") {
      p.persistProfile(p.profile);
      if (p.profile.goal) saveWorkspaceAnswers({ goal: p.profile.goal });
    }
    if (p.userId) {
      p.trackStep(
        stepAdvancedEvent({
          step: p.step,
          flow: p.flow,
          nextIndex: next,
          profile: p.profile,
          role: p.role,
          contracts: p.contracts,
          handoffInvited: p.handoffInvited,
          timeSpentSeconds,
        })
      ).catch(() => {});
    }
    p.goToIndex(next);
  };

  return { busy, handleContinue };
}
