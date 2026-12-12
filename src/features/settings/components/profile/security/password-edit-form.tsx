"use client";

import { Tick02Icon } from "@hugeicons/core-free-icons";
import { motion } from "motion/react";
import type { ReactNode } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { PasswordChange } from "@/settings/hooks/use-password-change";
import { fadeInUp } from "@/settings/utils";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");

const PASSWORD_INPUT_CLASS =
  "h-12 border-border/80 bg-background text-foreground transition-all duration-300 focus:border-primary focus:ring-2 focus:ring-primary/10";

interface PasswordEditFormProps {
  password: PasswordChange;
  /** Extra settings shown between the fields and the actions (the 2FA row). */
  children?: ReactNode;
}

const PasswordEditForm = ({ password, children }: PasswordEditFormProps) => (
  <motion.div variants={fadeInUp} className="space-y-6">
    <div className="space-y-3">
      <Label className="text-sm font-medium text-foreground">
        Current password
      </Label>
      <Input
        type="password"
        value={password.currentPassword}
        onChange={(e) => password.setCurrentPassword(e.target.value)}
        className={PASSWORD_INPUT_CLASS}
      />
    </div>
    <div className="space-y-3">
      <Label className="text-sm font-medium text-foreground">
        New password
      </Label>
      <Input
        type="password"
        value={password.newPassword}
        onChange={(e) => password.setNewPassword(e.target.value)}
        className={PASSWORD_INPUT_CLASS}
      />
    </div>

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
