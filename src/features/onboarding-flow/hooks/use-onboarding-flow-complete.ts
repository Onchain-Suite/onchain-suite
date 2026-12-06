"use client";

import { PRIVATE_ROUTES } from "@/config/app-routes";

import {
  type OnboardingContract,
  type ProjectProfile,
  type Role,
} from "../constants/guided";
import {
  DURATION_FORMATTED_STORAGE_KEY,
  DURATION_SECONDS_STORAGE_KEY,
  FLOW_VERSION,
} from "../constants/onboarding-flow";
import { type OnboardingData } from "../types";
import {
  buildFinalData,
  durationCookies,
  formatDuration,
  onboardingCompleteCookie,
  wizardTotalSeconds,
} from "../utils/onboarding-flow-completion";
import { type CompleteOnboardingParams } from "./use-onboarding-tracking";
import {
  FIRST_MILE_SECTOR_KEY,
  stampPendingStartPath,
  WIZARD_STARTED_KEY,
} from "@/onboarding";

interface UseOnboardingFlowCompleteParams {
  userId: string | undefined;
  formData: Partial<OnboardingData>;
  profile: ProjectProfile;
  role: Role;
  handoffInvited: boolean;
  contracts: OnboardingContract[];
  markCompleted: () => void;
  completeOnboarding: (payload: CompleteOnboardingParams) => Promise<void>;
  startIndexing: (contracts: OnboardingContract[]) => Promise<void>;
  push: (href: string) => void;
}

/** Finishing the wizard: stamp the durable markers, report, hop to the workspace. */
export function useOnboardingFlowComplete(
  params: UseOnboardingFlowCompleteParams
) {
  return async (stepData: Partial<OnboardingData>) => {
    const { userId, profile, contracts } = params;
    // A normal finish must not also fire the abandonment flush.
    params.markCompleted();
    const finalData = buildFinalData({
      formData: params.formData,
      stepData,
      profile,
      role: params.role,
      handoffInvited: params.handoffInvited,
      contracts,
    });

    // The start answer orders Home's setup steps. Stamp it for Home to adopt
    // (the fallback when the save on the server cannot reach it).
    stampPendingStartPath(profile.start);
    // Stamp the sector durably so the dashboard first-mile can skip the
    // "index your contract" nudge for web2 clients.
    try {
      if (finalData.sector?.trim()) {
        localStorage.setItem(FIRST_MILE_SECTOR_KEY, finalData.sector.trim());
      }
    } catch {
      // storage blocked (private mode); the banner falls back to offering the
      // optional index nudge, which is safe.
    }

    const totalSeconds = wizardTotalSeconds(
      sessionStorage.getItem(WIZARD_STARTED_KEY),
      Date.now()
    );
    sessionStorage.removeItem(WIZARD_STARTED_KEY);
    localStorage.setItem(DURATION_SECONDS_STORAGE_KEY, String(totalSeconds));
    localStorage.setItem(
      DURATION_FORMATTED_STORAGE_KEY,
      formatDuration(totalSeconds)
    );
    for (const cookie of durationCookies(totalSeconds)) {
      document.cookie = cookie;
    }
    document.cookie = onboardingCompleteCookie();

    try {
      if (userId) {
        await params.completeOnboarding({
          totalTimeSeconds: totalSeconds,
          currentStep: "plan_selection",
          stepData: { ...finalData },
          flowVersion: FLOW_VERSION,
        });
      }
    } catch (error) {
      console.error("Error completing onboarding:", error);
    }

    // Indexing was started as soon as the contract was known. This covers a
    // contract it could not be started for then; one already started is
    // skipped. Fire-and-forget: it must never delay the hop to the workspace.
    if (userId) params.startIndexing(contracts).catch(() => undefined);

    params.push(PRIVATE_ROUTES.DASHBOARD);
  };
}
