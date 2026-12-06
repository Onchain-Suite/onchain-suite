import { motion } from "framer-motion";
import { memo } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { StepError } from "./step-error";
import { ArrowPathIcon } from "./two-factor-icons";
import { STEP_MOTION } from "@/settings/constants/two-factor";
import type { TwoFactorAction } from "@/settings/types/two-factor";

interface PasswordStepProps {
  action: TwoFactorAction;
  password: string;
  loading: boolean;
  error: string;
  onPasswordChange: (value: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
}

/** Password confirmation before enrolling or disabling 2FA. */
export const PasswordStep = memo(function PasswordStep({
  action,
  password,
  loading,
  error,
  onPasswordChange,
  onSubmit,
  onCancel,
}: PasswordStepProps) {
  return (
    <motion.div key="password" {...STEP_MOTION.slide} className="space-y-4">
      <div className="space-y-3">
        <Label className="text-sm font-medium">Password Confirmation</Label>
        <Input
          type="password"
          value={password}
          onChange={(e) => onPasswordChange(e.target.value)}
          placeholder="Enter your current password"
          className="h-11 bg-muted/30"
          autoFocus
        />
        <StepError message={error} />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel} className="h-10">
          Cancel
        </Button>
        <Button
          onClick={onSubmit}
          disabled={loading || !password}
          className="h-10 min-w-[100px]"
        >
          {loading ? (
            <ArrowPathIcon
              className="mr-2 h-4 w-4 animate-spin"
              aria-hidden="true"
            />
          ) : null}
          {action === "disable" ? "Disable 2FA" : "Continue"}
        </Button>
      </div>
    </motion.div>
  );
});
