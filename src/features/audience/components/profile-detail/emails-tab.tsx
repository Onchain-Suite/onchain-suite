import { memo } from "react";

import type { AudienceProfileEmailEvent } from "@/audience/audience.service";
import {
  CursorArrowRaysIcon,
  ExclamationCircleIcon,
  EyeIcon,
  PaperAirplaneIcon,
} from "@/audience/components/profile-detail/profile-detail-icons";
import { RegionHeading } from "@/audience/components/profile-detail/region-heading";
import { formatDateTime } from "@/audience/utils";
import {
  EMAIL_STATUS_BADGE_CLASSES,
  emailStatusTone,
} from "@/audience/utils/profile-detail-format";

interface EmailRowProps {
  item: AudienceProfileEmailEvent;
}

const EmailRow = memo(function EmailRow({ item }: EmailRowProps) {
  const status = String(item.status);
  const tone = emailStatusTone(status);
  const sentAbsolute = formatDateTime(item.sentAt);
  return (
    <div className="flex items-center justify-between rounded-xl p-4 transition-colors hover:bg-muted/50">
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
          {tone === "clicked" ? (
            <CursorArrowRaysIcon
              className="h-4 w-4 text-success"
              aria-hidden="true"
            />
          ) : tone === "opened" ? (
            <EyeIcon className="h-4 w-4 text-info" aria-hidden="true" />
          ) : tone === "bounced" ? (
            <ExclamationCircleIcon
              className="h-4 w-4 text-error"
              aria-hidden="true"
            />
          ) : (
            <PaperAirplaneIcon
              className="h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{item.subject}</p>
          <p className="truncate text-sm text-muted-foreground">
            Sent {sentAbsolute.length > 0 ? sentAbsolute : item.sentAt}
            {item.campaignId ? ` · Campaign ${item.campaignId}` : ""}
          </p>
        </div>
      </div>
      <span
        className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium capitalize ${EMAIL_STATUS_BADGE_CLASSES[tone]}`}
      >
        {status}
      </span>
    </div>
  );
});

interface EmailsTabProps {
  isLoading: boolean;
  items: AudienceProfileEmailEvent[] | undefined;
}

export const EmailsTab = memo(function EmailsTab({
  isLoading,
  items,
}: EmailsTabProps) {
  const rows = items ?? [];
  return (
    <div>
      <RegionHeading
        title="Email History"
        description="Campaign emails sent to this contact and their engagement."
      />
      <div className="space-y-3">
        {isLoading ? (
          <>
            <div className="h-16 w-full rounded-xl skeleton-wave" />
            <div className="h-16 w-full rounded-xl skeleton-wave" />
            <div className="h-16 w-2/3 rounded-xl skeleton-wave" />
          </>
        ) : rows.length > 0 ? (
          rows.map((item) => <EmailRow key={item.id} item={item} />)
        ) : (
          <div className="text-sm text-muted-foreground">
            No campaign emails have been sent to this contact yet
          </div>
        )}
      </div>
    </div>
  );
});
