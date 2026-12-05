import { memo, useMemo } from "react";

import { TableSkeleton } from "@/components/page/page-skeleton";

import { ContactsEmptyState } from "./contacts-empty-state";
import { SelectionActions } from "./selection-actions";
import type { AudienceOverview } from "@/audience/audience.service";
import {
  ContactsTable,
  type ContactsTableProps,
} from "@/audience/components/contacts-table/contacts-table";
import type { ContactSortDir } from "@/audience/types/audience-page";
import type { ContactRow } from "@/audience/utils/contact-row";

interface ContactsPanelProps {
  loading: boolean;
  error: boolean;
  rows: ContactRow[];
  overview: AudienceOverview | undefined;
  fieldColumns: ContactsTableProps["fieldColumns"];
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  sortDir: ContactSortDir | null;
  onCycleSort: () => void;
  copiedId: string | null;
  onOpen: (id: string) => void;
  onCopy: (row: ContactRow) => void;
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  recipientCount: number;
  availableTags: string[];
  applyingTags: boolean;
  selectedWallets: string[];
  deleting: boolean;
  onCompose: () => void;
  onApplyTags: (tags: string[]) => Promise<void>;
  onEnqueued: () => void;
  onDeleteSelected: () => void;
}

/** The Contacts tab body: skeleton, error, empty state or the contacts grid. */
export const ContactsPanel = memo(function ContactsPanel({
  loading,
  error,
  rows,
  overview,
  fieldColumns,
  selectedIds,
  onSelectionChange,
  sortDir,
  onCycleSort,
  copiedId,
  onOpen,
  onCopy,
  page,
  pageSize,
  totalItems,
  totalPages,
  onPageChange,
  onPageSizeChange,
  recipientCount,
  availableTags,
  applyingTags,
  selectedWallets,
  deleting,
  onCompose,
  onApplyTags,
  onEnqueued,
  onDeleteSelected,
}: ContactsPanelProps) {
  const paging = useMemo(
    () => ({
      page,
      pageSize,
      totalItems,
      totalPages,
      onPageChange,
      onPageSizeChange,
    }),
    [page, pageSize, totalItems, totalPages, onPageChange, onPageSizeChange]
  );

  let body;
  if (loading) {
    body = <TableSkeleton rows={8} />;
  } else if (error) {
    body = (
      <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
        Failed to load contacts.
      </div>
    );
  } else if (rows.length === 0) {
    body = <ContactsEmptyState />;
  } else {
    body = (
      <ContactsTable
        rows={rows}
        overview={overview}
        selectedIds={selectedIds}
        onSelectionChange={onSelectionChange}
        selectionActions={
          <SelectionActions
            recipientCount={recipientCount}
            availableTags={availableTags}
            applyingTags={applyingTags}
            selectedWallets={selectedWallets}
            deleting={deleting}
            onCompose={onCompose}
            onApplyTags={onApplyTags}
            onEnqueued={onEnqueued}
            onDelete={onDeleteSelected}
          />
        }
        sortDir={sortDir}
        copiedId={copiedId}
        onCycleSort={onCycleSort}
        onOpen={onOpen}
        onCopy={onCopy}
        fieldColumns={fieldColumns}
        paging={paging}
      />
    );
  }

  return <div className="space-y-3">{body}</div>;
});
