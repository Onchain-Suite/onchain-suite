import { TeamInviteRow } from "./team-invite-row";
import { TeamMemberRow } from "./team-member-row";
import { useTeamRowActions } from "@/settings/hooks/use-team-row-actions";
import { type TeamRow, teamRowKey } from "@/settings/utils/team-roster";

interface TeamRosterListProps {
  organizationId: string | null;
  /** Owner or admin: rows carry their remove, cancel, resend and role controls. */
  canEdit: boolean;
  /** The page of members and pending invites to show. */
  rows: TeamRow[];
}

export function TeamRosterList({
  organizationId,
  canEdit,
  rows,
}: TeamRosterListProps) {
  const actions = useTeamRowActions(organizationId);
  return (
    <ul className="divide-y divide-border/50">
      {rows.map((row) =>
        row.kind === "member" ? (
          <TeamMemberRow
            key={teamRowKey(row)}
            member={row.member}
            actions={canEdit ? actions : null}
          />
        ) : (
          <TeamInviteRow
            key={teamRowKey(row)}
            invite={row.invite}
            actions={canEdit ? actions : null}
          />
        )
      )}
    </ul>
  );
}
