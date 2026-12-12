import { memo } from "react";

import { Button } from "@/components/ui/button";

import { TeamPerson } from "./team-person";
import { ROSTER_ROW_CLASS } from "@/settings/constants/account-roster";
import type { TeamRowActions } from "@/settings/hooks/use-team-row-actions";
import type { OrganizationInvite } from "@/settings/organization-members.service";

interface TeamInviteRowProps {
  invite: OrganizationInvite;
  actions: TeamRowActions;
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
      <div className="flex shrink-0 items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => actions.resendInvite(invite.id)}
          disabled={actions.resending}
        >
          Resend
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => actions.cancelInvite(invite.id)}
          disabled={actions.cancelling}
        >
          Cancel
        </Button>
      </div>
    </li>
  );
});
