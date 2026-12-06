import { motion } from "framer-motion";
import { memo } from "react";

import { Button } from "@/components/ui/button";

import { QrCodeIcon } from "./two-factor-icons";
import { STEP_MOTION } from "@/settings/constants/two-factor";
import type { TwoFactorAction } from "@/settings/types/two-factor";

interface SetupIntroStepProps {
  onChoose: (action: TwoFactorAction) => void;
}

/** Initial step when 2FA is off: introduce the authenticator app. */
export const SetupIntroStep = memo(function SetupIntroStep({
  onChoose,
}: SetupIntroStepProps) {
  return (
    <motion.div
      key="disabled-initial"
      {...STEP_MOTION.rise}
      className="space-y-6"
    >
      <div className="flex flex-col items-center justify-center gap-4 py-4 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/5 shadow-inner">
          <QrCodeIcon className="h-10 w-10 text-primary" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-medium text-foreground">
            Authenticator App
          </h4>
          <p className="text-sm text-muted-foreground max-w-[260px] mx-auto">
            Use apps like Google Authenticator or Authy to generate verification
            codes.
          </p>
        </div>
      </div>
      <Button
        onClick={() => onChoose("enable")}
        className="w-full h-11 shadow-lg shadow-primary/20"
      >
        Setup 2FA
      </Button>
    </motion.div>
  );
});
