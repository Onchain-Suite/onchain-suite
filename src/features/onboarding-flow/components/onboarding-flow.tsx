"use client";

import { useOnboardingFlow } from "../hooks/use-onboarding-flow";
import {
  GuidedShell,
  StepContract,
  StepDns,
  StepGoal,
  StepPlan,
  StepProject,
  StepTechnical,
} from "./guided";
import { CerebraGuide } from "./guided/cerebra-guide";
import { HandoffFlow } from "./handoff-flow";
import { OnboardingFlowFooter } from "./onboarding-flow-footer";

export function OnboardingFlow() {
  const f = useOnboardingFlow();
  const { at, profile } = f;

  // An invited developer runs the scoped handoff flow instead of the owner journey.
  if (f.handoffMode) return <HandoffFlow />;

  return (
    <>
      <GuidedShell
        stepIndex={f.stepIndex}
        flow={f.flow}
        // The plan step owns its own Back / Skip / Continue, so the shell footer is omitted for it.
        footer={
          at === "plan" ? undefined : (
            <OnboardingFlowFooter
              showBack={f.stepIndex > 0}
              busy={f.busy}
              skipping={f.skipping}
              continueDisabled={f.continueDisabled}
              onBack={f.onBack}
              onContinue={f.onContinue}
            />
          )
        }
      >
        {at === "project" && (
          <StepProject
            value={profile}
            onChange={f.setProfile}
            onEnter={f.onContinue}
          />
        )}
        {at === "goal" && (
          <StepGoal
            start={profile.start}
            value={profile.goal}
            onChange={f.setGoal}
          />
        )}
        {at === "technical" && (
          <StepTechnical
            role={f.role}
            onRole={f.chooseRole}
            onHandoffSent={f.setHandoffSentTo}
          />
        )}
        {at === "dns" && (
          <StepDns
            handingOver={f.role === "operator"}
            handoffSent={Boolean(f.handoffSentTo)}
            website={profile.website}
          />
        )}
        {at === "contract" && (
          <StepContract
            value={profile.contract}
            onChange={f.setContract}
            chain={profile.chains[0] ?? null}
            onChain={f.setContractChain}
            manual={f.manual}
            onManual={f.setManual}
            chains={profile.chains}
          />
        )}
        {at === "plan" && (
          <StepPlan onBack={f.onBack} onCompleted={f.onPlanCompleted} />
        )}
      </GuidedShell>
      <CerebraGuide line={f.cerebraSays} cheer={f.cheer} />
    </>
  );
}
