import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";
import { authClient } from "@/lib/auth-client";
import { getSecurityStatus } from "@/lib/passkey";

import { TWO_FACTOR_ERRORS, TWO_FACTOR_TOASTS } from "../constants/two-factor";
import type { TwoFactorAction, TwoFactorStep } from "../types/two-factor";
import {
  canSkipPasswordStep,
  extractTotpSecret,
  isCompleteTotpCode,
  sanitizeTotpCode,
  twoFactorErrorMessage,
} from "../utils/two-factor";

interface UseTwoFactorFlowParams {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after 2FA is enabled or disabled so the parent can refresh. */
  onStatusChange?: () => void;
}

/** State machine and handlers of the two-factor setup dialog. */
export function useTwoFactorFlow({
  open,
  onOpenChange,
  onStatusChange,
}: UseTwoFactorFlowParams) {
  const { data: session } = authClient.useSession();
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

  const fail = (err: unknown, fallback: string) => {
    const message = twoFactorErrorMessage(err, fallback);
    setError(message);
    toast.error(message);
  };

  const enableWithoutPassword = async () => {
    setLoading(true);
    setError("");
    try {
      // No password in the body: allowed for passwordless (OAuth) accounts.
      // better-auth 1.7 can also enable email OTP, which has no QR code or
      // backup codes, so ask for TOTP and only read them on a TOTP response.
      const res = await authClient.twoFactor.enable({ method: "totp" });
      if (res.data?.method === "totp") {
        setTotpURI(res.data.totpURI);
        setBackupCodes(res.data.backupCodes ?? []);
        setStep("qr");
      } else {
        fail(res.error, TWO_FACTOR_ERRORS.startWithoutPassword);
      }
    } catch (e) {
      fail(e, TWO_FACTOR_ERRORS.startWithoutPassword);
    } finally {
      setLoading(false);
    }
  };

  const goToPasswordStep = useStableCallback((action: TwoFactorAction) => {
    if (canSkipPasswordStep(action, hasPassword)) {
      enableWithoutPassword().catch(() => undefined);
      return;
    }
    setPendingAction(action);
    setPassword("");
    setError("");
    setStep("password");
  });

  const submitPassword = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await authClient.twoFactor.enable({
        password,
        method: "totp",
      });
      if (res.data?.method === "totp") {
        setTotpURI(res.data.totpURI);
        setBackupCodes(res.data.backupCodes ?? []);
        setPassword("");
        setStep("qr");
      } else if (res.error) {
        fail(res.error, TWO_FACTOR_ERRORS.startWithPassword);
      }
    } catch (e) {
      fail(e, TWO_FACTOR_ERRORS.startWithPassword);
    } finally {
      setLoading(false);
    }
  };

  const verify = async () => {
    if (!isCompleteTotpCode(twoFACode)) {
      setError(TWO_FACTOR_ERRORS.codeTooShort);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await authClient.twoFactor.verifyTotp({ code: twoFACode });
      if (res.data) {
        toast.success(TWO_FACTOR_TOASTS.enabled);
        setStep("backup");
        // 2FA is on now: let the parent refresh the session + status row.
        onStatusChange?.();
      } else if (res.error) {
        fail(res.error, TWO_FACTOR_ERRORS.verify);
      }
    } catch (e) {
      fail(e, TWO_FACTOR_ERRORS.verify);
    } finally {
      setLoading(false);
    }
  };

  const disable = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await authClient.twoFactor.disable({ password });
      if (res.data) {
        toast.success(TWO_FACTOR_TOASTS.disabled);
        onOpenChange(false);
        // Refresh session + status in place instead of a full page reload.
        onStatusChange?.();
      } else {
        fail(res.error, TWO_FACTOR_ERRORS.disable);
      }
    } catch (e) {
      fail(e, TWO_FACTOR_ERRORS.disable);
    } finally {
      setLoading(false);
    }
  };

  const submitPasswordStep = useStableCallback(() => {
    (pendingAction === "disable" ? disable() : submitPassword()).catch(
      () => undefined
    );
  });

  const submitCode = useStableCallback(() => {
    verify().catch(() => undefined);
  });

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

  return {
    isEnabled: Boolean(session?.user?.twoFactorEnabled),
    step,
    pendingAction,
    password,
    twoFACode,
    loading,
    error,
    totpURI,
    totpSecret,
    backupCodes,
    goToPasswordStep,
    submitPasswordStep,
    submitCode,
    changePassword,
    changeCode,
    cancelPassword,
    cancelCode,
    close,
  };
}
