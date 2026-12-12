import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { TeamRoleSelect } from "./team-role-select";
import { ROSTER_FORM_CLASS } from "@/settings/constants/account-roster";
import type { TeamInvite } from "@/settings/hooks/use-team-invite";

interface TeamInviteFormProps {
  invite: TeamInvite;
}

export function TeamInviteForm({ invite }: TeamInviteFormProps) {
  return (
    <form
      className={`${ROSTER_FORM_CLASS} sm:grid-cols-[1fr_auto]`}
      onSubmit={(e) => {
        e.preventDefault();
        invite.submit();
      }}
    >
      <Input
        type="email"
        value={invite.draft.email}
        onChange={(e) => invite.setEmail(e.target.value)}
        placeholder="teammate@company.com"
      />
      <TeamRoleSelect
        value={invite.draft.role}
        onChange={invite.setRole}
        triggerClassName="sm:w-36"
      />
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" size="sm" disabled={invite.isPending}>
          {invite.isPending ? "Sending…" : "Send invite"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={invite.close}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
