"use client";

import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { useRouter, useSearchParams } from "next/navigation";
import React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { useSession } from "@/lib/auth-client";

import {
  GuidedShell,
  StepContract,
  StepDns,
  StepGoal,
  StepPlan,
  StepProject,
  StepTechnical,
} from "./components/guided";
import { CerebraGuide } from "./components/guided/cerebra-guide";
import { HandoffFlow } from "./components/handoff-flow";
import { cerebraLine } from "./constants/cerebra-lines";
import {
  EMPTY_PROFILE,
  flowFor,
  HANDOFF_MODE,
  type ManualContractDraft,
  profileReady,
  type ProjectProfile,
  type Role,
  type StepId,
} from "./constants/guided";
import { isStartPath } from "./constants/guided";
import {
  resolveResumeFlowStep,
  useCreateOrganization,
  useOnboardingPersistence,
  useOnboardingTracking,
} from "./hooks";
import { useOnboardingContracts } from "./hooks/use-onboarding-contracts";
import { useStartIndexing } from "./hooks/use-start-indexing";
import { type OnboardingData } from "./types";
import { classify } from "./utils/contract-input";
import { INDEXING_START_WAIT_MS, settleWithin } from "./utils/indexing-start";
import { sectorGroupOf } from "./utils/sector";
import {
  answersService,
  type SetWorkspaceAnswersBody,
} from "@/features/onboarding/answers.service";
import { useOnboardingAbandonment } from "@/features/onboarding/hooks/use-onboarding-abandonment";
import {
  FIRST_MILE_SECTOR_KEY,
  FIRST_MILE_STARTED_KEY,
  WIZARD_STARTED_KEY,
} from "@/features/onboarding/utils/onboarding-timing";
import { stampPendingStartPath } from "@/features/onboarding/utils/start-path";
import { hugeicon } from "@/shared/components/common/hugeicon";
import { AUTH_ROUTES, PRIVATE_ROUTES } from "@/shared/config/app-routes";

const ArrowRightIcon = hugeicon(ArrowRight01Icon, "ArrowRightIcon");

const FLOW_VERSION = "onboarding-guided-v2";

/** Best-effort: the wizard never stops because an answer could not be saved. */
const saveWorkspaceAnswers = (
  answers: Omit<SetWorkspaceAnswersBody, "source">
) => {
  answersService
    .set({ ...answers, source: "onboarding" })
    .catch(() => undefined);
};
/** Past the end of any flow: the clamped position lands on the plan. */
const LAST_STEP = 99;

export function OnboardingFlow() {
  const { push } = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending } = useSession();
  const user = session?.user;

  // The invited developer the owner handed setup to runs a separate, scoped flow
  // (sending domain + contract against the existing org); everything below is the
  // owner's journey and does not apply to them.
  const handoffMode = searchParams?.get("mode") === HANDOFF_MODE;

  React.useEffect(() => {
    if (!isPending && !session) {
      push(AUTH_ROUTES.LOGIN);
    }
  }, [session, isPending, push]);

  // Safety net: onboarding is the OWNER's journey. The backend marks
  // `user.onboardingCompleted` true for invited members on invite accept
  // (docs/backend.md 2026-07-29) - anyone carrying that flag is bounced
  // straight to the team dashboard, whatever path routed them here. New
  // owners (auto-provisioned org, flag false) still onboard normally. The
  // handoff flow is the one exception: an invited member reaches it on purpose,
  // flag set and all, to finish the setup they were brought in for.
  React.useEffect(() => {
    if (handoffMode) return;
    if (isPending || !session) return;
    const onboarded =
      (session.user as { onboardingCompleted?: unknown } | undefined)
        ?.onboardingCompleted === true;
    if (!onboarded) return;
    const activeOrgId = session.session?.activeOrganizationId;
    document.cookie =
      "onchain.onboardingComplete=1; Path=/; Max-Age=31536000; SameSite=Lax";
    if (typeof activeOrgId === "string" && activeOrgId.length > 0) {
      document.cookie = `onchain.selectedOrgId=${encodeURIComponent(
        activeOrgId
      )}; Path=/; Max-Age=31536000; SameSite=Lax`;
    }
    push(PRIVATE_ROUTES.DASHBOARD);
  }, [handoffMode, isPending, session, push]);

  React.useEffect(() => {
    const reason = searchParams?.get("reason") ?? null;
    if (reason === "missing_org") {
      // A fixed id dedupes the toast: this effect re-runs under StrictMode and
      // whenever searchParams changes (e.g. `step` being set).
      toast.error("Please complete onboarding to continue.", {
        id: "onboarding-missing-org",
      });
    }
  }, [searchParams]);

  React.useEffect(() => {
    if (!isPending && session) {
      const now = String(Date.now());
      // Per-session wizard clock (cleared on completion).
      if (!sessionStorage.getItem(WIZARD_STARTED_KEY)) {
        sessionStorage.setItem(WIZARD_STARTED_KEY, now);
      }
      // Durable first-mile clock: survives the hop to the dashboard and reloads,
      // so time-to-value can be measured through to the workspace going live.
      // Not cleared here - `useTimeToValue` closes it.
      try {
        if (!localStorage.getItem(FIRST_MILE_STARTED_KEY)) {
          localStorage.setItem(FIRST_MILE_STARTED_KEY, now);
        }
      } catch {
        // storage blocked (private mode); time-to-value simply won't report
      }
    }
  }, [session, isPending]);

  const {
    data: formData,
    step: persistedStep,
    setStep,
    setData,
  } = useOnboardingPersistence<OnboardingData>(user?.id);

  const { progress, resume, trackStep, completeOnboarding } =
    useOnboardingTracking();
  const createOrganization = useCreateOrganization();

  // The guided flow branches on who sets up the technical side (Section 0.5). Step index is the
  // position within that branched flow; the backend only knows `organization_setup` and
  // `plan_selection`, so everything up to the plan is tracked as the former.
  const [role, setRole] = React.useState<Role>("builder");
  const [profile, setProfile] = React.useState<ProjectProfile>(EMPTY_PROFILE);
  // The persisted step (URL ?step= + localStorage) is the single source of the guided position, so
  // a reload or re-mount restores the exact step instead of snapping back to the project step.
  // Before the profile is seeded from storage, fall back to the saved answer,
  // so the flow (and the step it resumes on) has its real length from the start.
  const flow = flowFor(
    role,
    profile.start || (isStartPath(formData.startPath) ? formData.startPath : "")
  );
  const stepIndex = Math.max(
    0,
    Math.min((persistedStep ?? 1) - 1, flow.length - 1)
  );
  const [stepStartedAtMs, setStepStartedAtMs] = React.useState<number>(
    Date.now()
  );
  const [busy, setBusy] = React.useState(false);
  // The developer invited from the technical step, so the DNS step can say the
  // records travel with that invite.
  const [handoffSentTo, setHandoffSentTo] = React.useState<string | null>(null);
  // A contract entered by hand on step 4 (the fallback when auto-find misses).
  const [manual, setManual] = React.useState<ManualContractDraft | null>(null);

  // Handing the technical setup over drops the contract step, so anything added
  // before switching must not linger into completion.
  const chooseRole = React.useCallback((r: Role) => {
    setRole(r);
    if (r === "operator") setManual(null);
  }, []);

  // The one contract the backend indexes (see use-onboarding-contracts).
  const allContracts = useOnboardingContracts(profile, manual);
  const startIndexing = useStartIndexing();
  // The contract's chain lives in one place, the profile, whichever step set
  // it. A second copy here let an address found nowhere on the contract step
  // fall back to the chain of the address it replaced.
  const setContractChain = React.useCallback(
    (chain: string | null) =>
      setProfile((p) => ({ ...p, chains: chain ? [chain] : [] })),
    []
  );

  const at: StepId = flow[Math.min(stepIndex, flow.length - 1)];

  // Report wizard time for protocols that leave before finishing. Measures the
  // current step's partial time (prior steps already sent their completed
  // times); `markCompleted` disarms it so a normal finish is not double-logged.
  const { markCompleted } = useOnboardingAbandonment({
    enabled: Boolean(user?.id),
    startedAtMs: stepStartedAtMs,
    stepName: at === "plan" ? "plan_selection" : "organization_setup",
  });

  // The server-side resume block seeds the starting step exactly once per
  // mount; afterwards local navigation + progress sync own the step.
  const resumeAppliedRef = React.useRef(false);
  // Seed the profile from persisted/resumed data exactly once.
  const seededRef = React.useRef(false);
  // The org is created on leaving the project step; guard against a repeat if
  // the user steps back into it and forward again.
  const orgCreatedRef = React.useRef(false);

  // Seed the project profile from whatever the persistence/resume layer restored.
  React.useEffect(() => {
    if (seededRef.current) return;
    if (formData.organizationName || formData.websiteUrl || formData.sector) {
      seededRef.current = true;
      setProfile((p) => ({
        ...p,
        firstName: formData.firstName ?? p.firstName,
        name: formData.organizationName ?? p.name,
        website: formData.websiteUrl ?? p.website,
        sector: formData.sector ?? p.sector,
        description: formData.description ?? p.description,
        start: isStartPath(formData.startPath) ? formData.startPath : p.start,
        goal: formData.businessGoal ?? p.goal,
      }));
    }
  }, [formData]);

  const persistProfile = React.useCallback(
    (p: ProjectProfile) => {
      setData({
        firstName: p.firstName,
        organizationName: p.name,
        websiteUrl: p.website,
        sector: p.sector,
        description: p.description,
        startPath: p.start || undefined,
        businessGoal: p.goal || undefined,
      });
    },
    [setData]
  );

  const goToIndex = (next: number) => {
    setStep(Math.max(1, next + 1));
    setStepStartedAtMs(Date.now());
  };

  const handleBack = () => {
    if (stepIndex > 0) goToIndex(stepIndex - 1);
  };

  const handleContinue = async () => {
    const now = Date.now();
    const timeSpentSeconds = Math.max(
      0,
      Math.floor((now - stepStartedAtMs) / 1000)
    );

    if (at === "project") {
      if (!profileReady(profile) || busy) return;
      persistProfile(profile);

      if (!orgCreatedRef.current) {
        setBusy(true);
        const ok = await createOrganization({
          name: profile.name,
          websiteUrl: profile.website,
          description: profile.description,
        });
        setBusy(false);
        if (!ok) return;
        orgCreatedRef.current = true;
        // The workspace exists, so a contract given on this step starts
        // indexing now rather than after the plan. Settled (briefly) before
        // the step is tracked: both write the same progress record.
        await settleWithin(startIndexing(allContracts), INDEXING_START_WAIT_MS);
        // The workspace exists now: save what it starts from on it, so Home
        // has it on any device and a drop-off later still leaves the answer.
        if (profile.start) {
          saveWorkspaceAnswers({ startPath: profile.start });
        }

        if (user?.id) {
          trackStep({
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
              completionPercentage: 50,
              guidedStep: "project",
              role,
              sectorType: sectorGroupOf(profile.sector),
            },
          }).catch(() => {});
        }
      }
      goToIndex(stepIndex + 1);
      return;
    }

    // technical / dns / contract: nothing here blocks. Each hop is tracked (coarse
    // step name, `guidedStep` for the real granularity) so drop-off per guided
    // step is visible; entering the plan flips to the plan_selection step.
    const next = stepIndex + 1;
    if (at === "contract") {
      await settleWithin(startIndexing(allContracts), INDEXING_START_WAIT_MS);
    }
    if (at === "goal") {
      persistProfile(profile);
      if (profile.goal) saveWorkspaceAnswers({ goal: profile.goal });
    }
    if (user?.id) {
      const enteringPlan = flow[next] === "plan";
      trackStep({
        stepName: enteringPlan ? "plan_selection" : "organization_setup",
        action: enteringPlan ? "started" : "completed",
        timeSpentSeconds,
        currentStep: enteringPlan ? "plan_selection" : "organization_setup",
        flowVersion: FLOW_VERSION,
        metadata: {
          guidedStep: at,
          nextGuidedStep: flow[next],
          role,
          ...(at === "contract"
            ? { contractsPicked: allContracts.length }
            : {}),
          ...(at === "goal" ? { businessGoal: profile.goal } : {}),
          ...(at === "technical"
            ? { handoffInvited: Boolean(handoffSentTo) }
            : {}),
        },
        // In step data too, so the backend's goal segment is set at this step
        // rather than only at completion.
        ...(at === "goal" && profile.goal
          ? { stepData: { businessGoal: profile.goal } }
          : {}),
      }).catch(() => {});
    }
    goToIndex(next);
  };

  const handleOnboardingComplete = async (
    stepData: Partial<OnboardingData>
  ) => {
    // A normal finish must not also fire the abandonment flush.
    markCompleted();
    const finalData = {
      ...formData,
      ...stepData,
      sector: profile.sector,
      // Everything we collected, so the server has the full picture to analyse by:
      // Web3 vs Web2, who set up the technical side, whether a developer was invited,
      // whether a contract was given, and which plan was chosen.
      sectorType: sectorGroupOf(profile.sector),
      role,
      handoffInvited: Boolean(handoffSentTo),
      hasContractAddress:
        profile.contract.trim().length > 0 || allContracts.length > 0,
      flowVersion: FLOW_VERSION,
      ...(allContracts.length > 0 ? { contracts: allContracts } : {}),
    };

    // Stamp the sector durably so the dashboard first-mile can skip the
    // "index your contract" nudge for web2 clients (indexing is optional; for
    // web2 it does not apply at all).
    // The start answer orders Home's setup steps. Stamp it for Home to adopt
    // (the fallback when the save below cannot reach the server).
    stampPendingStartPath(profile.start);
    try {
      if (finalData.sector?.trim()) {
        localStorage.setItem(FIRST_MILE_SECTOR_KEY, finalData.sector.trim());
      }
    } catch {
      // storage blocked (private mode); the banner falls back to offering the
      // optional index nudge, which is safe.
    }

    const startRaw = sessionStorage.getItem(WIZARD_STARTED_KEY);
    const startedAtMs = startRaw ? Number(startRaw) : Date.now();
    const totalSeconds = Math.max(
      0,
      Math.floor((Date.now() - startedAtMs) / 1000)
    );
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const formatted = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;

    sessionStorage.removeItem(WIZARD_STARTED_KEY);
    localStorage.setItem(
      "onchain.onboarding.durationSeconds",
      String(totalSeconds)
    );
    localStorage.setItem("onchain.onboarding.durationFormatted", formatted);
    document.cookie = `onchain.onboarding_duration_seconds=${encodeURIComponent(
      String(totalSeconds)
    )}; Path=/; Max-Age=31536000; SameSite=Lax`;
    document.cookie = `onchain.onboarding_duration_formatted=${encodeURIComponent(
      formatted
    )}; Path=/; Max-Age=31536000; SameSite=Lax`;
    document.cookie =
      "onchain.onboardingComplete=1; Path=/; Max-Age=31536000; SameSite=Lax";

    try {
      if (user?.id) {
        await completeOnboarding({
          totalTimeSeconds: totalSeconds,
          currentStep: "plan_selection",
          stepData: finalData,
          flowVersion: FLOW_VERSION,
        });
      }
    } catch (error) {
      console.error("Error completing onboarding:", error);
    }

    // Indexing was started as soon as the contract was known (the project or
    // contract step). This covers a contract it could not be started for then;
    // one already started is skipped. Fire-and-forget: it must never delay the
    // hop to the workspace.
    if (user?.id) startIndexing(allContracts).catch(() => undefined);

    push(PRIVATE_ROUTES.DASHBOARD);
  };

  // Resumable onboarding: seed the starting step exactly once per mount, then
  // never touch it again - local navigation owns the step after that. The
  // guard is essential: this effect re-runs on every `progress` change (each
  // track event updates it), and without it the seed would keep snapping the
  // user back to the project step the moment they advanced. The guided flow
  // collapses the backend's two known steps onto its own ends - `plan_selection`
  // resumes at the plan step, anything else starts at the project step (the
  // default), so we only ever move forward to the plan, never back.
  React.useEffect(() => {
    if (!user?.id || resumeAppliedRef.current) return;
    if (!progress || progress.is_completed) return;
    resumeAppliedRef.current = true;

    const landsOnPlan =
      resume?.status === "in_progress"
        ? resolveResumeFlowStep(resume.step) === 2
        : progress.current_step === "plan_selection";
    if (landsOnPlan) {
      // The plan is always last. The position clamps to the flow, so this lands
      // on the plan whatever the flow's length turns out to be once the
      // profile loads (a contract team's flow is one step longer).
      setStep(LAST_STEP);
      setStepStartedAtMs(Date.now());
    }

    if (progress.step_data && Object.keys(progress.step_data).length > 0) {
      setData(progress.step_data as Partial<OnboardingData>);
    }
  }, [user?.id, progress, resume, setData, setStep]);

  // Each guided step logs a "started" event when it comes on screen. The backend step name stays
  // one of its two known values (so resume + completion stay compatible), while `guidedStep` in
  // the metadata carries the real per-step granularity the funnel needs.
  React.useEffect(() => {
    if (!user?.id) return;
    const coarse = at === "plan" ? "plan_selection" : "organization_setup";
    trackStep({
      stepName: coarse,
      action: "started",
      currentStep: coarse,
      flowVersion: FLOW_VERSION,
      metadata: { guidedStep: at },
    }).catch(() => {});
  }, [user?.id, at, trackStep]);

  const skipping =
    at === "dns" || (at === "contract" && allContracts.length === 0);
  const continueDisabled =
    busy ||
    (at === "project" && !profileReady(profile)) ||
    (at === "goal" && !profile.goal);

  // Cerebra's scripted line for the current step + the answers so far. The contract label comes
  // from the same local classifier the project step shows; the DNS verify-state and the chosen
  // plan live inside their own steps, so those lines fall back to the role-aware default.
  const contractGuess = classify(profile.contract);
  const cerebraSays = cerebraLine({
    step: at,
    profile,
    contractLabel:
      contractGuess.form === "empty" || contractGuess.form === "unknown"
        ? null
        : contractGuess.label,
    role,
    handoffTo: handoffSentTo,
    picked: allContracts[0]?.name ?? null,
  });

  // An invited developer runs the scoped handoff flow instead of the owner journey above.
  if (handoffMode) return <HandoffFlow />;

  return (
    <>
      <GuidedShell
        stepIndex={stepIndex}
        flow={flow}
        // The plan step owns its own Back / Skip / Continue, so the shell footer is omitted for it.
        footer={
          at === "plan" ? undefined : (
            <>
              {stepIndex > 0 ? (
                <Button
                  variant="secondary"
                  onClick={handleBack}
                  disabled={busy}
                >
                  Back
                </Button>
              ) : (
                <span />
              )}
              <Button
                variant={skipping ? "secondary" : "default"}
                onClick={handleContinue}
                disabled={continueDisabled}
              >
                {busy ? "Saving…" : skipping ? "Skip for now" : "Continue"}
                {!busy && !skipping ? (
                  <ArrowRightIcon
                    aria-hidden="true"
                    className="ml-1.5 h-4 w-4"
                  />
                ) : null}
              </Button>
            </>
          )
        }
      >
        {at === "project" && (
          <StepProject
            value={profile}
            onChange={setProfile}
            onEnter={handleContinue}
          />
        )}
        {at === "goal" && (
          <StepGoal
            start={profile.start}
            value={profile.goal}
            onChange={(goal) => setProfile((p) => ({ ...p, goal }))}
          />
        )}
        {at === "technical" && (
          <StepTechnical
            role={role}
            onRole={chooseRole}
            onHandoffSent={setHandoffSentTo}
          />
        )}
        {at === "dns" && (
          <StepDns
            handingOver={role === "operator"}
            handoffSent={Boolean(handoffSentTo)}
            website={profile.website}
          />
        )}
        {at === "contract" && (
          <StepContract
            value={profile.contract}
            onChange={(v) => setProfile((p) => ({ ...p, contract: v }))}
            chain={profile.chains[0] ?? null}
            onChain={setContractChain}
            manual={manual}
            onManual={setManual}
            chains={profile.chains}
          />
        )}
        {at === "plan" && (
          <StepPlan
            onBack={handleBack}
            onCompleted={(plan) =>
              handleOnboardingComplete({ selectedPlan: plan })
            }
          />
        )}
      </GuidedShell>
      <CerebraGuide
        line={cerebraSays}
        cheer={at === "project" && profileReady(profile)}
      />
    </>
  );
}
