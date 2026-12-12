import type { Dispatch, SetStateAction } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import type { TwoFactorStep } from "@/settings/types/two-factor";
import { sanitizeTotpCode } from "@/settings/utils/two-factor";

interface UseTwoFactorFieldHandlersParams {
  error: string;
  setError: Dispatch<SetStateAction<string>>;
  setPassword: Dispatch<SetStateAction<string>>;
  setTwoFACode: Dispatch<SetStateAction<string>>;
  setStep: Dispatch<SetStateAction<TwoFactorStep>>;
  onOpenChange: (open: boolean) => void;
}

/** Stable field-change and cancel handlers of the two-factor dialog. */
export function useTwoFactorFieldHandlers({
  error,
  setError,
  setPassword,
  setTwoFACode,
  setStep,
  onOpenChange,
}: UseTwoFactorFieldHandlersParams) {
  const changePassword = useStableCallback((value: string) => {
    setPassword(value);
  });

  const changeCode = useStableCallback((raw: string) => {
    setTwoFACode(sanitizeTotpCode(raw));
    if (error) setError("");
  });

  const cancelPassword = useStableCallback(() => {
    setError("");
    setStep("initial");
  });

  const cancelCode = useStableCallback(() => {
    setError("");
    setTwoFACode("");
    setStep("initial");
  });

  const close = useStableCallback(() => onOpenChange(false));

  return { changePassword, changeCode, cancelPassword, cancelCode, close };
}
