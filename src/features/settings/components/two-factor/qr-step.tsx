import { motion } from "framer-motion";
import { memo } from "react";
import QRCode from "react-qr-code";

import { CopyButton } from "@/components/common/copy-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { StepError } from "./step-error";
import { ArrowPathIcon, CheckIcon } from "./two-factor-icons";
import {
  QR_SIZE,
  QR_STYLE,
  STEP_MOTION,
  TOTP_CODE_LENGTH,
} from "@/settings/constants/two-factor";
import { isCompleteTotpCode } from "@/settings/utils/two-factor";

interface QrStepProps {
  totpURI: string;
  totpSecret: string;
  code: string;
  loading: boolean;
  error: string;
  isEnabled: boolean;
  onCodeChange: (raw: string) => void;
  onVerify: () => void;
  onCancel: () => void;
}

/** Scan the QR code (or copy the key) and verify the first TOTP code. */
export const QrStep = memo(function QrStep({
  totpURI,
  totpSecret,
  code,
  loading,
  error,
  isEnabled,
  onCodeChange,
  onVerify,
  onCancel,
}: QrStepProps) {
  return (
    <motion.div key="qr" {...STEP_MOTION.scale} className="space-y-6">
      <div className="flex flex-col items-center gap-6">
        <div className="relative flex items-center justify-center rounded-2xl border border-border/50 bg-qr-canvas p-4 shadow-sm">
          {totpURI ? (
            <QRCode value={totpURI} size={QR_SIZE} style={QR_STYLE} />
          ) : (
            <div className="h-40 w-40 animate-pulse bg-muted rounded-lg" />
          )}
        </div>
        <p className="text-center text-sm text-muted-foreground">
          Scan this QR code with your authenticator app
        </p>
      </div>

      {totpSecret ? (
        <div className="rounded-lg border border-border/60 bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground">
            Can&apos;t scan? Enter this key manually:
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <code className="min-w-0 flex-1 break-all font-mono text-xs text-foreground">
              {totpSecret}
            </code>
            <CopyButton value={totpSecret} label="Copy setup key" />
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        <Label className="text-sm font-medium">Verification code</Label>
        <Input
          value={code}
          onChange={(e) => onCodeChange(e.target.value)}
          placeholder="000000"
          className="h-12 text-center text-lg tracking-[0.5em] font-mono bg-muted/30"
          maxLength={TOTP_CODE_LENGTH}
          autoComplete="one-time-code"
        />
        <StepError message={error} centered />
      </div>

      {isEnabled && (
        <div className="rounded-lg bg-success/10 p-3 text-xs text-success">
          2FA is currently enabled. Verify a new code to change devices.
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel} className="h-10">
          Cancel
        </Button>
        <Button
          onClick={onVerify}
          disabled={loading || !isCompleteTotpCode(code)}
          className="h-10 min-w-[100px] bg-success hover:bg-success/90 text-on-status"
        >
          {loading ? (
            <ArrowPathIcon
              className="mr-2 h-4 w-4 animate-spin"
              aria-hidden="true"
            />
          ) : (
            <CheckIcon className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          Verify
        </Button>
      </div>
    </motion.div>
  );
});
