"use client";

import { Tick02Icon } from "@hugeicons/core-free-icons";
import { motion } from "motion/react";
import type { ReactNode } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import PasswordField from "./password-field";
import type { PasswordChange } from "@/settings/hooks/use-password-change";
import { fadeInUp } from "@/settings/utils";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");

interface PasswordEditFormProps {
  password: PasswordChange;
  /** Extra settings shown between the fields and the actions (the 2FA row). */
  children?: ReactNode;
}

const PasswordEditForm = ({ password, children }: PasswordEditFormProps) => (
  <motion.div variants={fadeInUp} className="space-y-6">
    <PasswordField
      label="Current password"
      value={password.currentPassword}
      onChange={password.setCurrentPassword}
      autoComplete="current-password"
      error={password.errors.currentPassword}
    />
    <PasswordField
      label="New password"
      value={password.newPassword}
      onChange={password.setNewPassword}
      autoComplete="new-password"
      error={password.errors.newPassword}
    />
    <PasswordField
      label="Confirm new password"
      value={password.confirmPassword}
      onChange={password.setConfirmPassword}
      autoComplete="new-password"
      error={password.errors.confirmPassword}
    />

    {children}

    <div className="flex justify-end gap-3 border-t border-border/40 pt-4">
      <Button type="button" variant="ghost" onClick={password.cancel}>
        Cancel
      </Button>
      <Button
        onClick={password.submit}
        disabled={password.loading}
        className="gap-2"
      >
        <CheckIcon className="h-4 w-4" aria-hidden="true" />
        {password.loading ? "Updating..." : "Update password"}
      </Button>
    </div>
  </motion.div>
);

export default PasswordEditForm;
