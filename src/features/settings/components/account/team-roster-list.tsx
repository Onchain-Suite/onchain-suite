import { TeamInviteRow } from "./team-invite-row";
import { TeamMemberRow } from "./team-member-row";
import { useTeamRowActions } from "@/settings/hooks/use-team-row-actions";
import { type TeamRow, teamRowKey } from "@/settings/utils/team-roster";

interface TeamRosterListProps {
  organizationId: string | null;
  /** The page of members and pending invites to show. */
  rows: TeamRow[];
}

export function TeamRosterList({ organizationId, rows }: TeamRosterListProps) {
  const actions = useTeamRowActions(organizationId);
  return (
    <ul className="divide-y divide-border/50">
      {rows.map((row) =>
        row.kind === "member" ? (
          <TeamMemberRow
            key={teamRowKey(row)}
            member={row.member}
            actions={actions}
          />
        ) : (
          <TeamInviteRow
            key={teamRowKey(row)}
            invite={row.invite}
            actions={actions}
          />
        )
      )}
    </ul>
  );
}
