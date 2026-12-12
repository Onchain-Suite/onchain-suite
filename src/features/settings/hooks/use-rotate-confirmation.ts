"use client";

import { useState } from "react";

import type { IdentitySecretEnvironment } from "../utils/inapp-identity";
import { nextRotateStep } from "../utils/inapp-identity-rotate";

/** Two-click rotation: ask first for a configured secret, then rotate. */
export function useRotateConfirmation(
  onRotate: (environment: IdentitySecretEnvironment) => void
) {
  const [confirming, setConfirming] =
    useState<IdentitySecretEnvironment | null>(null);

  const requestRotate = (
    environment: IdentitySecretEnvironment,
    configured: boolean
  ) => {
    if (nextRotateStep(confirming, environment, configured) === "confirm") {
      setConfirming(environment);
      return;
    }
    setConfirming(null);
    onRotate(environment);
  };

  return { confirming, requestRotate };
}
