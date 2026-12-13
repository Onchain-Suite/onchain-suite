"use client";

import { Edit02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import PasskeysSection from "../passkeys-section";
import {
  DefinitionGrid,
  StatusPill,
} from "@/settings/components/settings-card";

const PencilIcon = hugeicon(Edit02Icon, "PencilIcon");

interface SecuritySummaryProps {
  twoFactorAllowed: boolean;
  twoFactorEnabled: boolean;
  passwordChangedLabel: string | null;
  onEditPassword: () => void;
}

const SecuritySummary = ({
  twoFactorAllowed,
  twoFactorEnabled,
  passwordChangedLabel,
  onEditPassword,
}: SecuritySummaryProps) => (
  <div className="space-y-6">
    <DefinitionGrid
      items={[
        ...(twoFactorAllowed
          ? [
              {
                label: "Two-factor authentication",
                value: (
                  <div className="flex flex-wrap items-center gap-2">
                    <span>{twoFactorEnabled ? "Enabled" : "Disabled"}</span>
                    <StatusPill tone={twoFactorEnabled ? "success" : "pending"}>
                      {twoFactorEnabled ? "Protected" : "Needs setup"}
                    </StatusPill>
                  </div>
                ),
              },
            ]
          : []),
        {
          label: "Password",
          value: (
            <div className="flex flex-wrap items-center gap-3">
              <span>
                {passwordChangedLabel
                  ? `Last changed ${passwordChangedLabel}`
                  : "Password managed securely"}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={onEditPassword}
                className="gap-2"
              >
                <PencilIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Edit
              </Button>
            </div>
          ),
        },
      ]}
    />

    <PasskeysSection />
  </div>
);

export default SecuritySummary;
