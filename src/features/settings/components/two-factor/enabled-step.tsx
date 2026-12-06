import { motion } from "framer-motion";
import { memo } from "react";

import { Button } from "@/components/ui/button";

import {
  ArrowPathIcon,
  LockClosedIcon,
  ShieldCheckIcon,
} from "./two-factor-icons";
import { STEP_MOTION } from "@/settings/constants/two-factor";
import type { TwoFactorAction } from "@/settings/types/two-factor";

interface EnabledStepProps {
  onChoose: (action: TwoFactorAction) => void;
}

/** Initial step when 2FA is already on: reconfigure or disable. */
export const EnabledStep = memo(function EnabledStep({
  onChoose,
}: EnabledStepProps) {
  return (
    <motion.div
      key="enabled-initial"
      {...STEP_MOTION.rise}
      className="space-y-6"
    >
      <div className="rounded-xl bg-success/10 p-4 border border-success/20">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-full bg-success/20 p-1">
            <ShieldCheckIcon
              className="h-4 w-4 text-success"
              aria-hidden="true"
            />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-success">
              2FA is currently enabled
            </p>
            <p className="text-xs text-success">
              Your account is protected with TOTP. You can reconfigure it or
              disable it below.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-3">
        <Button
          variant="outline"
          onClick={() => onChoose("enable")}
          className="h-11 w-full justify-start gap-3 border-border/60 hover:bg-muted/50"
        >
          <ArrowPathIcon
            className="h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <div className="flex flex-col items-start">
            <span className="text-sm font-medium">Reconfigure 2FA</span>
          </div>
        </Button>
        <Button
          variant="outline"
          onClick={() => onChoose("disable")}
          className="h-11 w-full justify-start gap-3 border-border/60 hover:bg-error-bg hover:text-error hover:border-error/20 transition-colors"
        >
          <LockClosedIcon className="h-4 w-4" aria-hidden="true" />
          <span className="text-sm font-medium">Disable 2FA</span>
        </Button>
      </div>
    </motion.div>
  );
});
