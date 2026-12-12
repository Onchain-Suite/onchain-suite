"use client";

import { ShieldCheckIcon as ShieldCheckGlyph } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { SettingsCard } from "../settings-card";
import TwoFactorAuthModal from "../two-factor-auth-modal";
import ProfileLoadError from "./profile-load-error";
import PasswordEditForm from "./security/password-edit-form";
import SecuritySkeleton from "./security/security-skeleton";
import SecuritySummary from "./security/security-summary";
import TwoFactorSettingRow from "./security/two-factor-setting-row";
import { useSecurityCard } from "@/settings/hooks/use-security-card";

const ShieldCheckIcon = hugeicon(ShieldCheckGlyph, "ShieldCheckIcon");

const Security = () => {
  const { view, retry, password, passwordChangedLabel, twoFactor } =
    useSecurityCard();

  return (
    <>
      {twoFactor.allowed ? (
        <TwoFactorAuthModal
          open={twoFactor.modalOpen}
          onOpenChange={twoFactor.setModalOpen}
          onStatusChange={twoFactor.refreshStatus}
        />
      ) : null}
      <SettingsCard
        title="Security"
        description="Password and sign-in protection"
        action={
          view === "summary" && twoFactor.allowed ? (
            <Button size="sm" onClick={twoFactor.openModal} className="gap-2">
              <ShieldCheckIcon className="h-4 w-4" aria-hidden="true" />
              {twoFactor.enabled ? "Manage 2FA" : "Set up 2FA"}
            </Button>
          ) : null
        }
      >
        {view === "loading" ? <SecuritySkeleton /> : null}
        {view === "error" ? (
          <ProfileLoadError
            message="Live security details are temporarily unavailable. Please retry in a moment."
            onRetry={retry}
          />
        ) : null}
        {view === "editing" ? (
          <PasswordEditForm password={password}>
            {twoFactor.allowed ? (
              <TwoFactorSettingRow
                enabled={twoFactor.enabled}
                onManage={twoFactor.openModal}
              />
            ) : null}
          </PasswordEditForm>
        ) : null}
        {view === "summary" ? (
          <SecuritySummary
            twoFactorAllowed={twoFactor.allowed}
            twoFactorEnabled={twoFactor.enabled}
            passwordChangedLabel={passwordChangedLabel}
            onEditPassword={password.startEditing}
          />
        ) : null}
      </SettingsCard>
    </>
  );
};

export default Security;
