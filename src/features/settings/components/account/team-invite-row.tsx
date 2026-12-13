import { memo } from "react";

import { Button } from "@/components/ui/button";

import { ConfirmActionButton } from "../confirm-action-button";
import { TeamPerson } from "./team-person";
import { ROSTER_ROW_CLASS } from "@/settings/constants/account-roster";
import type { TeamRowActions } from "@/settings/hooks/use-team-row-actions";
import type { OrganizationInvite } from "@/settings/organization-members.service";

interface TeamInviteRowProps {
  invite: OrganizationInvite;
  /** Null when the viewer may not edit: the row is read-only. */
  actions: TeamRowActions | null;
}

export const TeamInviteRow = memo(function TeamInviteRow({
  invite,
  actions,
}: TeamInviteRowProps) {
  return (
    <li className={ROSTER_ROW_CLASS}>
      <TeamPerson
        muted
        initialFrom={invite.email}
        title={invite.email}
        subtitle={`Pending · ${invite.roleLabel}`}
      />
      {actions ? (
        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => actions.resendInvite(invite.id)}
            disabled={actions.resending}
          >
            Resend
          </Button>
          <ConfirmActionButton
            title={`Cancel the invite to ${invite.email}?`}
            description="The invite link stops working, so they can no longer join with it. You can send a new invite later."
            confirmLabel="Cancel invite"
            pending={actions.cancelling}
            disabled={actions.cancelling}
            onConfirm={(done) =>
              actions.cancelInvite(invite.id, { onSuccess: done })
            }
          >
            Cancel
          </ConfirmActionButton>
        </div>
      ) : null}
    </li>
  );
});
