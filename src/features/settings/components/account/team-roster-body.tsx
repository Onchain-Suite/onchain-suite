import { ListPager } from "@/components/common/list-pager";

import { SettingsLoadError } from "./form-parts/settings-load-error";
import { RosterEmptyState } from "./roster-empty-state";
import { RosterSkeleton } from "./roster-skeleton";
import { TeamRosterList } from "./team-roster-list";
import type { TeamRoster } from "@/settings/hooks/use-team-roster";

interface TeamRosterBodyProps {
  roster: TeamRoster;
}

/** The roster: skeleton while loading, an error with Retry, empty, or rows. */
export function TeamRosterBody({ roster }: TeamRosterBodyProps) {
  if (roster.isLoading) return <RosterSkeleton />;
  if (roster.isError) {
    return (
      <SettingsLoadError
        message="Couldn't load the team."
        onRetry={roster.retry}
      />
    );
  }
  if (roster.isEmpty) {
    return (
      <RosterEmptyState title="No team members yet">
        Invite teammates to collaborate on segments, campaigns, and sending.
      </RosterEmptyState>
    );
  }
  return (
    <>
      <TeamRosterList
        organizationId={roster.organizationId}
        canEdit={roster.canEdit}
        rows={roster.pager.items}
      />
      <ListPager pagination={roster.pager} label="teammates" />
    </>
  );
}
