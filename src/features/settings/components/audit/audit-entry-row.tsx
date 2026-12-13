import { memo } from "react";

import type { AuditEntry } from "@/settings/audit.service";
import { areaLabel, initials, timeAgo } from "@/settings/utils/audit-format";

interface AuditEntryRowProps {
  entry: AuditEntry;
}

export const AuditEntryRow = memo(function AuditEntryRow({
  entry,
}: AuditEntryRowProps) {
  return (
    <li className="flex items-start gap-3 py-3">
      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-link"
        aria-hidden="true"
      >
        {initials(entry.actorLabel)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-foreground">
          <span className="font-medium">{entry.actorLabel}</span>{" "}
          <span className="text-muted-foreground">{entry.action}</span>
          {entry.target ? (
            <>
              {" "}
              <span className="font-medium">{entry.target.label}</span>
            </>
          ) : null}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {areaLabel(entry.area)}
          <span className="mx-1.5 opacity-50">·</span>
          {timeAgo(entry.at)}
        </p>
      </div>
    </li>
  );
});
