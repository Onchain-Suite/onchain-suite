import { memo } from "react";

import { Button } from "@/components/ui/button";

import { TeamPerson } from "./team-person";
import { TeamRoleSelect } from "./team-role-select";
import { ROSTER_ROW_CLASS } from "@/settings/constants/account-roster";
import type { TeamRowActions } from "@/settings/hooks/use-team-row-actions";
import type { OrganizationMember } from "@/settings/organization-members.service";
import { memberDisplayName } from "@/settings/utils/team-roster";

interface TeamMemberRowProps {
  member: OrganizationMember;
  actions: TeamRowActions;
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
          <span className="rounded-full border border-border/70 px-2.5 py-1 text-xs font-medium text-muted-foreground">
            Owner
          </span>
        ) : (
          <>
            <TeamRoleSelect
              value={member.role}
              onChange={(role) =>
                actions.changeRole({ userId: member.userId, role })
              }
              triggerClassName="h-8 w-28 text-xs"
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => actions.removeMember(member.userId)}
              disabled={actions.removing}
            >
              Remove
            </Button>
          </>
        )}
      </div>
    </li>
  );
});
