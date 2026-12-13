"use client";

import { SettingsCard } from "../settings-card";
import { TeamHeaderAction } from "./team-header-action";
import { TeamInviteForm } from "./team-invite-form";
import { TeamRosterBody } from "./team-roster-body";
import { TeamSeats } from "./team-seats";
import { useTeamInvite } from "@/settings/hooks/use-team-invite";
import { useTeamRoster } from "@/settings/hooks/use-team-roster";

export function TeamCard() {
  const roster = useTeamRoster();
  const { organizationId, seats, seatsFull, canEdit } = roster;
  const invite = useTeamInvite(organizationId);

  return (
    <SettingsCard
      replayBlock
      title="Team"
      description="Access and member roles"
      action={
        canEdit ? (
          <TeamHeaderAction
            seatsFull={seatsFull}
            inviting={invite.inviting}
            disabled={!organizationId}
            onInvite={invite.open}
          />
        ) : null
      }
    >
      {seats ? (
        <TeamSeats usage={seats} pendingInvites={roster.pendingInviteCount} />
      ) : null}

      {canEdit && invite.inviting && !seatsFull ? (
        <TeamInviteForm invite={invite} />
      ) : null}

      <TeamRosterBody roster={roster} />
    </SettingsCard>
  );
}
