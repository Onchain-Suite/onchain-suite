"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import type { AudienceSegment } from "../audience.service";
import { audienceService } from "../audience.service";
import {
  AUDIENCE_OVERVIEW_KEY,
  AUDIENCE_SEGMENTS_KEY,
  LISTS_PAGE_SIZE,
} from "../constants/audience-page";
import type { DeleteSegmentVars } from "../types/audience-page";
import type { RenameVars } from "../types/mutations";
import { describeListDeleted } from "../utils/audience-page-messages";
import { clampPage, pageSlice } from "../utils/audience-page-segments";
import { AUDIENCE_PROFILES_KEY } from "./use-contact-fields";

interface UseAudiencePageListsParams {
  segments: AudienceSegment[];
  flashCopied: (id: string) => void;
}

/** The Lists tab: client pagination, the inline new-list/new-tag forms, and the open/rename/delete flows. */
export function useAudiencePageLists({
  segments,
  flashCopied,
}: UseAudiencePageListsParams) {
  const queryClient = useQueryClient();
  // Inline "New list" form (no modal, per convention).
  const [creatingList, setCreatingList] = useState(false);
  const [creatingTag, setCreatingTag] = useState(false);
  // A list selected from the Lists table opens its in-page detail.
  const [selectedList, setSelectedList] = useState<AudienceSegment | null>(
    null
  );
  const [renameTarget, setRenameTarget] = useState<AudienceSegment | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<AudienceSegment | null>(
    null
  );
  // Paginate client-side so only one page is ever in the DOM. The requested
  // page is clamped, so deleting the last row of a page lands on the new last.
  const [requestedPage, setPage] = useState(1);
  const page = clampPage(requestedPage, segments.length, LISTS_PAGE_SIZE);
  const pagedSegments = useMemo(
    () => pageSlice(segments, page, LISTS_PAGE_SIZE),
    [segments, page]
  );

  const createMutation = useMutation({
    mutationFn: (input: { name: string }) =>
      audienceService.createSegment(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AUDIENCE_SEGMENTS_KEY });
      setCreatingList(false);
    },
  });

  const renameMutation = useMutation({
    mutationFn: (input: RenameVars) =>
      audienceService.renameSegment(input.id, input.name),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: AUDIENCE_SEGMENTS_KEY });
      // Keep an open detail view in sync with the new name.
      setSelectedList((prev) =>
        prev?.id === updated.id ? { ...prev, ...updated } : prev
      );
      setRenameTarget(null);
      toast.success("List renamed");
    },
    onError: (e) =>
      toast.error(e instanceof Error ? e.message : "Couldn't rename list"),
  });

  const deleteMutation = useMutation({
    mutationFn: (vars: DeleteSegmentVars) =>
      audienceService.deleteSegment(
        vars.id,
        vars.deleteContacts
          ? { deleteContacts: true, confirmCount: vars.confirmCount }
          : undefined
      ),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: AUDIENCE_SEGMENTS_KEY });
      queryClient.invalidateQueries({ queryKey: AUDIENCE_PROFILES_KEY });
      queryClient.invalidateQueries({ queryKey: AUDIENCE_OVERVIEW_KEY });
      setSelectedList((prev) => (prev?.id === vars.id ? null : prev));
      setDeleteTarget(null);
      toast.success(describeListDeleted(res));
    },
    onError: (e) =>
      toast.error(e instanceof Error ? e.message : "Couldn't delete list"),
  });

  // Copy a list's ID: the handle developers pass to POST /events (`listIds`)
  // or POST /audience/segments/:id/members to add contacts to this list.
  const copyListId = useStableCallback((id: string) => {
    navigator.clipboard?.writeText(id).then(
      () => {
        flashCopied(id);
        toast.success("List ID copied");
      },
      () => toast.error("Couldn't copy the List ID")
    );
  });

  const resetTransient = useStableCallback(() => {
    setSelectedList(null);
    setCreatingTag(false);
  });
  const startNewList = useStableCallback(() => setCreatingList(true));
  const closeNewList = useStableCallback(() => setCreatingList(false));
  const startNewTag = useStableCallback(() => setCreatingTag(true));
  const closeNewTag = useStableCallback(() => setCreatingTag(false));
  const backToLists = useStableCallback(() => setSelectedList(null));
  const createList = useStableCallback((name: string) =>
    createMutation.mutate({ name })
  );
  const renameList = useStableCallback((id: string, name: string) =>
    renameMutation.mutate({ id, name })
  );
  const deleteList = useStableCallback((vars: DeleteSegmentVars) =>
    deleteMutation.mutate(vars)
  );
  const closeRename = useStableCallback(() => {
    if (!renameMutation.isPending) setRenameTarget(null);
  });
  const closeDelete = useStableCallback(() => {
    if (!deleteMutation.isPending) setDeleteTarget(null);
  });

  return {
    page,
    setPage,
    pagedSegments,
    creatingList,
    creatingTag,
    selectedList,
    openList: setSelectedList,
    renameTarget,
    openRename: setRenameTarget,
    closeRename,
    deleteTarget,
    openDelete: setDeleteTarget,
    closeDelete,
    resetTransient,
    startNewList,
    closeNewList,
    startNewTag,
    closeNewTag,
    backToLists,
    createList,
    creating: createMutation.isPending,
    renameList,
    renaming: renameMutation.isPending,
    deleteList,
    deleting: deleteMutation.isPending,
    copyListId,
  };
}
