import { memo } from "react";

import type { AudienceProfileActivityEvent } from "@/audience/audience.service";
import { ACTIVITY_ICONS } from "@/audience/components/profile-detail/profile-detail-icons";
import { RegionHeading } from "@/audience/components/profile-detail/region-heading";
import { formatDateTime, formatRelativeTime } from "@/audience/utils";
import { activityIconKind } from "@/audience/utils/profile-detail-format";

interface ActivityRowProps {
  item: AudienceProfileActivityEvent;
}

const ActivityRow = memo(function ActivityRow({ item }: ActivityRowProps) {
  const Icon = ACTIVITY_ICONS[activityIconKind(item.type)];
  const relative = formatRelativeTime(item.at);
  const absolute = formatDateTime(item.at);
  return (
    <div className="flex items-start gap-4 rounded-xl p-4 transition-colors hover:bg-muted/50">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-medium text-foreground">{item.title}</p>
        {item.description?.length ? (
          <p className="text-sm text-muted-foreground">{item.description}</p>
        ) : null}
      </div>
      <div className="shrink-0 text-right">
        <p className="text-xs text-muted-foreground">
          {relative.length > 0 ? relative : item.at}
        </p>
        {absolute.length > 0 && (
          <p className="text-xs text-muted-foreground">{absolute}</p>
        )}
      </div>
    </div>
  );
});

interface ActivityTabProps {
  isLoading: boolean;
  items: AudienceProfileActivityEvent[] | undefined;
}

export const ActivityTab = memo(function ActivityTab({
  isLoading,
  items,
}: ActivityTabProps) {
  const rows = items ?? [];
  return (
    <div>
      <RegionHeading
        title="Activity Timeline"
        description="Recent onchain and platform events for this contact."
      />
      <div className="space-y-4">
        {isLoading ? (
          <>
            <div className="h-16 w-full rounded-xl skeleton-wave" />
            <div className="h-16 w-full rounded-xl skeleton-wave" />
            <div className="h-16 w-2/3 rounded-xl skeleton-wave" />
          </>
        ) : rows.length > 0 ? (
          rows.map((item) => <ActivityRow key={item.id} item={item} />)
        ) : (
          <div className="text-sm text-muted-foreground">
            No activity recorded for this contact yet
          </div>
        )}
      </div>
    </div>
  );
});
