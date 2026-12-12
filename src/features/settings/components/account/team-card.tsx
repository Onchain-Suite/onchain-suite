"use client";

import Link from "next/link";

import { ListPager } from "@/components/common/list-pager";
import { Button } from "@/components/ui/button";

import { SettingsCard } from "../settings-card";
import { RosterAddButton } from "./roster-add-button";
import { RosterEmptyState } from "./roster-empty-state";
import { RosterSkeleton } from "./roster-skeleton";
import { TeamInviteForm } from "./team-invite-form";
import { TeamRosterList } from "./team-roster-list";
import { BILLING_HREF, TeamSeats } from "./team-seats";
import { useTeamInvite } from "@/settings/hooks/use-team-invite";
import { useTeamRoster } from "@/settings/hooks/use-team-roster";

export function TeamCard() {
  const roster = useTeamRoster();
  const { organizationId, seats, seatsFull } = roster;
  const invite = useTeamInvite(organizationId);

  return (
    <SettingsCard
      replayBlock
      title="Team"
      description="Access and member roles"
      action={
        seatsFull ? (
          // No seat to give: the next step is adding one, not an invite the
          // backend would refuse.
          <Button size="sm" asChild>
            <Link href={BILLING_HREF}>Add a seat</Link>
          </Button>
        ) : !invite.inviting ? (
          <RosterAddButton
            label="Invite member"
            onClick={invite.open}
            disabled={!organizationId}
          />
        ) : null
      }
    >
      {seats ? (
        <TeamSeats usage={seats} pendingInvites={roster.pendingInviteCount} />
      ) : null}

      {invite.inviting && !seatsFull ? (
        <TeamInviteForm invite={invite} />
      ) : null}

      {roster.isLoading ? (
        <RosterSkeleton />
      ) : roster.isEmpty ? (
        <RosterEmptyState title="No team members yet">
          Invite teammates to collaborate on segments, campaigns, and sending.
        </RosterEmptyState>
      ) : (
        <TeamRosterList
          organizationId={organizationId}
          rows={roster.pager.items}
        />
      )}
      <ListPager pagination={roster.pager} label="teammates" />
    </SettingsCard>
  );
}

export default TeamCard;
