import { memo } from "react";

import { NewListInline } from "./new-list-inline";
import type { AudienceSegment } from "@/audience/audience.service";
import { ListsEmpty } from "@/audience/components/audience-empty-states";
import { ListsTable } from "@/audience/components/lists/lists-table";
import { TablePager } from "@/audience/components/table-pager";
import { LISTS_PAGE_SIZE } from "@/audience/constants/audience-page";

interface ListsPanelProps {
  segments: AudienceSegment[];
  pagedSegments: AudienceSegment[];
  page: number;
  onPageChange: (page: number) => void;
  creatingList: boolean;
  creating: boolean;
  copiedId: string | null;
  onNewList: () => void;
  onCloseNewList: () => void;
  onCreate: (name: string) => void;
  onOpen: (segment: AudienceSegment) => void;
  onCopyId: (id: string) => void;
  onRename: (segment: AudienceSegment) => void;
  onDelete: (segment: AudienceSegment) => void;
}

/** The Lists tab body: the inline new-list form, the paged lists table and its empty state. */
export const ListsPanel = memo(function ListsPanel({
  segments,
  pagedSegments,
  page,
  onPageChange,
  creatingList,
  creating,
  copiedId,
  onNewList,
  onCloseNewList,
  onCreate,
  onOpen,
  onCopyId,
  onRename,
  onDelete,
}: ListsPanelProps) {
  return (
    <div className="space-y-4">
      {creatingList ? (
        <NewListInline
          pending={creating}
          onCreate={onCreate}
          onClose={onCloseNewList}
        />
      ) : null}

      {segments.length === 0 && !creatingList ? (
        <ListsEmpty onCreate={onNewList} />
      ) : segments.length > 0 ? (
        <>
          <ListsTable
            segments={pagedSegments}
            copiedId={copiedId}
            onOpen={onOpen}
            onCopyId={onCopyId}
            onRename={onRename}
            onDelete={onDelete}
          />
          <TablePager
            page={page}
            pageSize={LISTS_PAGE_SIZE}
            totalItems={segments.length}
            onPageChange={onPageChange}
          />
        </>
      ) : null}
    </div>
  );
});
