"use client";

import { AuditAreaFilter } from "./audit-area-filter";
import { AuditEmpty } from "./audit-empty";
import { AuditEntries } from "./audit-entries";
import { AuditError } from "./audit-error";
import { AuditSkeleton } from "./audit-skeleton";
import { SettingsCard } from "@/settings/components/settings-card";
import { useAuditLog } from "@/settings/hooks/use-audit-log";

/**
 * Settings → Audit log: every workspace change, who made it and when. Read-only
 * and newest-first, filterable by area. Owner/admin only (the backend 403s
 * otherwise; the page hides the tab for members).
 */
export function AuditLog() {
  const audit = useAuditLog();

  return (
    <SettingsCard
      title="Audit log"
      description="Every change to the workspace: who made it and when. Read-only and newest first."
    >
      <AuditAreaFilter
        areas={audit.areas}
        area={audit.area}
        onSelect={audit.setArea}
      />
      {audit.view === "loading" && <AuditSkeleton />}
      {audit.view === "error" && <AuditError onRetry={audit.retry} />}
      {audit.view === "empty" && <AuditEmpty />}
      {audit.view === "list" && (
        <AuditEntries
          entries={audit.entries}
          hasNextPage={audit.hasNextPage}
          isFetchingNextPage={audit.isFetchingNextPage}
          onLoadMore={audit.loadMore}
        />
      )}
    </SettingsCard>
  );
}

export default AuditLog;
