"use client";

import { useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { TagsEmpty } from "@/audience/components/audience-empty-states";
import { DeleteTagDialog } from "@/audience/components/audience-tags/delete-tag-dialog";
import { NewTagForm } from "@/audience/components/audience-tags/new-tag-form";
import { RenameTagDialog } from "@/audience/components/audience-tags/rename-tag-dialog";
import { TagDetailView } from "@/audience/components/audience-tags/tag-detail-view";
import { TagsTable } from "@/audience/components/audience-tags/tags-table";
import { TablePager } from "@/audience/components/table-pager";
import { TAGS_PER_PAGE } from "@/audience/constants/audience-tags";
import { useAudienceTagsActions } from "@/audience/hooks/use-audience-tags-actions";
import { useAudienceTagsData } from "@/audience/hooks/use-audience-tags-data";

export interface AudienceTagsTabProps {
  tags: string[];
  creating: boolean;
  onCancelCreate: () => void;
}

/**
 * Tags tab: a table of tags with per-tag contact counts and last-updated time.
 * Counts and timestamps come from the tag objects when the API supplies them,
 * and the count falls back to `listProfiles({ tag }).meta`. Tags in this app are
 * applied manually (via the contacts tag popover), so the rule reads "Manual".
 */
export function AudienceTagsTab({
  tags,
  creating,
  onCancelCreate,
}: AudienceTagsTabProps) {
  // A tag selected from the table opens its in-page member detail.
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const { rows, page, setPage, tagIdByName } = useAudienceTagsData(tags);
  const actions = useAudienceTagsActions(tagIdByName);
  const closeDetail = useStableCallback(() => setSelectedTag(null));

  if (selectedTag) {
    return <TagDetailView tag={selectedTag} onBack={closeDetail} />;
  }

  return (
    <div className="space-y-4">
      {creating ? <NewTagForm onCancel={onCancelCreate} /> : null}

      {tags.length === 0 ? (
        creating ? null : (
          <TagsEmpty />
        )
      ) : (
        <>
          <TagsTable
            rows={rows}
            onOpen={setSelectedTag}
            onRename={actions.startRename}
            onDelete={actions.startDelete}
          />
          <TablePager
            page={page}
            pageSize={TAGS_PER_PAGE}
            totalItems={tags.length}
            onPageChange={setPage}
          />
        </>
      )}

      <RenameTagDialog
        target={actions.renameTarget}
        pending={actions.renaming}
        onClose={actions.closeRename}
        onSubmit={actions.submitRename}
      />
      <DeleteTagDialog
        target={actions.deleteTarget}
        backedLists={actions.backedLists}
        pending={actions.deleting}
        onClose={actions.closeDelete}
        onConfirm={actions.confirmDelete}
      />
    </div>
  );
}
