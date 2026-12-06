import { ArrowRight01Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

const ArrowRightIcon = hugeicon(ArrowRight01Icon, "ArrowRightIcon");

interface OnboardingFlowFooterProps {
  showBack: boolean;
  busy: boolean;
  skipping: boolean;
  continueDisabled: boolean;
  onBack: () => void;
  onContinue: () => void;
}

/** Back / Continue (or Skip for now) for every step except the plan. */
export function OnboardingFlowFooter({
  showBack,
  busy,
  skipping,
  continueDisabled,
  onBack,
  onContinue,
}: OnboardingFlowFooterProps) {
  return (
    <>
      {showBack ? (
        <Button variant="secondary" onClick={onBack} disabled={busy}>
          Back
        </Button>
      ) : (
        <span />
      )}
      <Button
        variant={skipping ? "secondary" : "default"}
        onClick={onContinue}
        disabled={continueDisabled}
      >
        {busy ? "Saving…" : skipping ? "Skip for now" : "Continue"}
        {!busy && !skipping ? (
          <ArrowRightIcon aria-hidden="true" className="ml-1.5 h-4 w-4" />
        ) : null}
      </Button>
    </>
  );
}
