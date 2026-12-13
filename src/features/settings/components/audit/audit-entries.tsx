import { Button } from "@/components/ui/button";

import { AuditEntryRow } from "./audit-entry-row";
import type { AuditEntry } from "@/settings/audit.service";

interface AuditEntriesProps {
  entries: AuditEntry[];
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
}

export function AuditEntries({
  entries,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
}: AuditEntriesProps) {
  return (
    <>
      <ul className="divide-y divide-border/60">
        {entries.map((e) => (
          <AuditEntryRow key={e.id} entry={e} />
        ))}
      </ul>
      {hasNextPage ? (
        <div className="mt-4 flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-lg"
            disabled={isFetchingNextPage}
            onClick={onLoadMore}
          >
            {isFetchingNextPage ? "Loading…" : "Load more"}
          </Button>
        </div>
      ) : null}
    </>
  );
}
