import {
  type Dispatch,
  type SetStateAction,
  useEffect,
  useMemo,
  useState,
} from "react";

import { getSecurityStatus } from "@/lib/passkey";

import type {
  TwoFactorAction,
  TwoFactorStep,
} from "@/settings/types/two-factor";
import { extractTotpSecret } from "@/settings/utils/two-factor";

interface TwoFactorState {
  twoFACode: string;
  setTwoFACode: Dispatch<SetStateAction<string>>;
  password: string;
  setPassword: Dispatch<SetStateAction<string>>;
  loading: boolean;
  setLoading: Dispatch<SetStateAction<boolean>>;
  step: TwoFactorStep;
  setStep: Dispatch<SetStateAction<TwoFactorStep>>;
  pendingAction: TwoFactorAction;
  setPendingAction: Dispatch<SetStateAction<TwoFactorAction>>;
  totpURI: string;
  setTotpURI: Dispatch<SetStateAction<string>>;
  backupCodes: string[];
  setBackupCodes: Dispatch<SetStateAction<string[]>>;
  error: string;
  setError: Dispatch<SetStateAction<string>>;
  hasPassword: boolean;
  totpSecret: ReturnType<typeof extractTotpSecret>;
}

/** Field state of the two-factor dialog, reset each time the dialog opens. */
export function useTwoFactorState(open: boolean): TwoFactorState {
  const [twoFACode, setTwoFACode] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<TwoFactorStep>("initial");
  const [pendingAction, setPendingAction] = useState<TwoFactorAction>("enable");
  const [totpURI, setTotpURI] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [error, setError] = useState("");
  // Default true so we never wrongly enable-without-password for a real
  // password user.
  const [hasPassword, setHasPassword] = useState(true);

  const totpSecret = useMemo(() => extractTotpSecret(totpURI), [totpURI]);

  // Reset state when the modal opens, and learn whether this account has a
  // password (enable-with-password vs the passwordless OAuth path).
  useEffect(() => {
    if (!open) return;
    setStep("initial");
    setPendingAction("enable");
    setTwoFACode("");
    setPassword("");
    setTotpURI("");
    setBackupCodes([]);
    setError("");
    setLoading(false);
    getSecurityStatus()
      .then((status) => setHasPassword(status.hasPassword))
      .catch(() => setHasPassword(true));
  }, [open]);

  return {
    twoFACode,
    setTwoFACode,
    password,
    setPassword,
    loading,
    setLoading,
    step,
    setStep,
    pendingAction,
    setPendingAction,
    totpURI,
    setTotpURI,
    backupCodes,
    setBackupCodes,
    error,
    setError,
    hasPassword,
    totpSecret,
  };
}
