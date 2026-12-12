import { memo } from "react";

import { ConfirmActionButton } from "../confirm-action-button";
import { TeamPerson } from "./team-person";
import { TeamRoleBadge } from "./team-role-badge";
import { TeamRoleSelect } from "./team-role-select";
import { ROSTER_ROW_CLASS } from "@/settings/constants/account-roster";
import type { TeamRowActions } from "@/settings/hooks/use-team-row-actions";
import type { OrganizationMember } from "@/settings/organization-members.service";
import { memberDisplayName } from "@/settings/utils/team-roster";

interface TeamMemberRowProps {
  member: OrganizationMember;
  /** Null when the viewer may not edit: the row is read-only. */
  actions: TeamRowActions | null;
}

export const TeamMemberRow = memo(function TeamMemberRow({
  member,
  actions,
}: TeamMemberRowProps) {
  const name = memberDisplayName(member);
  return (
    <li className={ROSTER_ROW_CLASS}>
      <TeamPerson initialFrom={name} title={name} subtitle={member.email} />
      <div className="flex shrink-0 items-center gap-2">
        {member.role === "OWNER" ? (
          <TeamRoleBadge label="Owner" />
        ) : actions ? (
          <>
            <TeamRoleSelect
              value={member.role}
              onChange={(role) =>
                actions.changeRole({ userId: member.userId, role })
              }
              triggerClassName="h-8 w-28 text-xs"
            />
            <ConfirmActionButton
              title={`Remove ${name}?`}
              description="They lose access to this workspace right away. You can invite them again later."
              confirmLabel="Remove"
              pending={actions.removing}
              disabled={actions.removing}
              onConfirm={(done) =>
                actions.removeMember(member.userId, { onSuccess: done })
              }
            >
              Remove
            </ConfirmActionButton>
          </>
        ) : (
          <TeamRoleBadge label={member.roleLabel} />
        )}
      </div>
    </li>
  );
});
