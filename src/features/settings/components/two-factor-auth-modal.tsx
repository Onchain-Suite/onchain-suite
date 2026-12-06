import { AnimatePresence } from "framer-motion";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { TWO_FACTOR_DESCRIPTIONS } from "../constants/two-factor";
import { useTwoFactorFlow } from "../hooks/use-two-factor-flow";
import { BackupStep } from "./two-factor/backup-step";
import { EnabledStep } from "./two-factor/enabled-step";
import { PasswordStep } from "./two-factor/password-step";
import { QrStep } from "./two-factor/qr-step";
import { SetupIntroStep } from "./two-factor/setup-intro-step";

interface TwoFactorAuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Called after 2FA is enabled or disabled so the parent can refresh the
   * session + any status it renders. Without this the Security card kept
   * showing the pre-change state until a full page reload.
   */
  onStatusChange?: () => void;
}

const TwoFactorAuthModal = ({
  open,
  onOpenChange,
  onStatusChange,
}: TwoFactorAuthModalProps) => {
  const flow = useTwoFactorFlow({ open, onOpenChange, onStatusChange });
  const { isEnabled, step } = flow;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto p-0 gap-0 border-border/80 bg-background/95 backdrop-blur-xl">
        <div className="p-6 pb-0">
          <DialogHeader>
            <DialogTitle className="text-xl font-light tracking-tight text-foreground">
              Two-factor authentication
            </DialogTitle>
            <DialogDescription className="text-muted-foreground mt-1.5">
              {isEnabled && step === "initial"
                ? TWO_FACTOR_DESCRIPTIONS.manage
                : TWO_FACTOR_DESCRIPTIONS.setup}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            {isEnabled && step === "initial" && (
              <EnabledStep
                key="enabled-initial"
                onChoose={flow.goToPasswordStep}
              />
            )}
            {!isEnabled && step === "initial" && (
              <SetupIntroStep
                key="disabled-initial"
                onChoose={flow.goToPasswordStep}
              />
            )}
            {step === "password" && (
              <PasswordStep
                key="password"
                action={flow.pendingAction}
                password={flow.password}
                loading={flow.loading}
                error={flow.error}
                onPasswordChange={flow.changePassword}
                onSubmit={flow.submitPasswordStep}
                onCancel={flow.cancelPassword}
              />
            )}
            {step === "qr" && (
              <QrStep
                key="qr"
                totpURI={flow.totpURI}
                totpSecret={flow.totpSecret}
                code={flow.twoFACode}
                loading={flow.loading}
                error={flow.error}
                isEnabled={isEnabled}
                onCodeChange={flow.changeCode}
                onVerify={flow.submitCode}
                onCancel={flow.cancelCode}
              />
            )}
            {step === "backup" && (
              <BackupStep
                key="backup"
                backupCodes={flow.backupCodes}
                onDone={flow.close}
              />
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TwoFactorAuthModal;
