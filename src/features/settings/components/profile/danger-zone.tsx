"use client";

import { Alert02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import DeleteAccountDialog from "./danger-zone/delete-account-dialog";
import { SettingsCard } from "@/settings/components/settings-card";
import { useDeleteAccount } from "@/settings/hooks/use-delete-account";

const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);

/**
 * Self-serve account deletion (`DELETE /auth/account`, docs/backend.md
 * 2026-07-29). Sole-member workspaces are deleted with the account; owning a
 * workspace that still has other members returns 400
 * TRANSFER_OWNERSHIP_REQUIRED - surfaced with a clear next step.
 */
export default function DangerZone() {
  const controller = useDeleteAccount();

  return (
    <SettingsCard
      title="Danger zone"
      description="Permanently delete your account. You lose access to every workspace you belong to."
      className="border-destructive/40"
      action={
        <Button
          variant="destructive"
          className="shrink-0 rounded-xl"
          onClick={controller.openDialog}
        >
          Delete account
        </Button>
      }
    >
      <div className="flex items-start gap-3">
        <ExclamationTriangleIcon
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-destructive"
        />
        <p className="max-w-xl text-sm text-muted-foreground">
          Deleting your account removes your profile, removes you from every
          workspace you belong to, and deletes the workspaces where you are the
          only member. To leave or delete one workspace without losing the
          others, ask its owner or support instead.
        </p>
      </div>

      <DeleteAccountDialog controller={controller} />
    </SettingsCard>
  );
}
