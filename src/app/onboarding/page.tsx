import { Suspense } from "react";

import { AnimatedLoading } from "@/components/loading";

import { OnboardingFlow } from "@/onboarding-flow/components/onboarding-flow";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  return (
    <Suspense fallback={<AnimatedLoading />}>
      <OnboardingFlow />
    </Suspense>
  );
}
