import { motion } from "framer-motion";
import { memo } from "react";

import { CopyButton } from "@/components/common/copy-button";
import { Button } from "@/components/ui/button";

import { ExclamationCircleIcon } from "./two-factor-icons";
import { STEP_MOTION } from "@/settings/constants/two-factor";

interface BackupStepProps {
  backupCodes: string[];
  onDone: () => void;
}

/** Final step: show the one-time backup codes. */
export const BackupStep = memo(function BackupStep({
  backupCodes,
  onDone,
}: BackupStepProps) {
  return (
    <motion.div key="backup" {...STEP_MOTION.riseNoExit} className="space-y-6">
      <div className="rounded-xl bg-warning/10 p-4 border border-warning/20">
        <h4 className="flex items-center gap-2 font-medium text-warning">
          <ExclamationCircleIcon className="h-4 w-4" aria-hidden="true" />
          Save your backup codes
        </h4>
        <p className="mt-1 text-sm text-warning/80">
          If you lose access to your authenticator device, you can use these
          codes to log in. Keep them safe.
        </p>
      </div>

      <div className="relative rounded-lg border border-border/60 bg-muted/50 p-4 font-mono text-sm">
        <div className="grid grid-cols-2 gap-2 text-center">
          {backupCodes.map((code) => (
            <div
              key={code}
              className="rounded bg-background py-1 px-2 border border-border/40"
            >
              {code}
            </div>
          ))}
        </div>
        <CopyButton
          value={backupCodes.join("\n")}
          label="Copy backup codes"
          className="absolute right-2 top-2 h-8 w-8 hover:bg-background/80"
        />
      </div>

      <Button onClick={onDone} className="w-full h-11">
        I have saved my codes
      </Button>
    </motion.div>
  );
});
