"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import {
  audienceKeys,
  audienceService,
  TagBacksListsError,
} from "@/audience/audience.service";
import {
  AUDIENCE_SEGMENTS_KEY,
  AUDIENCE_TAGS_KEY,
} from "@/audience/constants/audience-page";
import type { TagBackedList } from "@/audience/contracts";
import type { DeleteTagVars, TagTarget } from "@/audience/types/audience-tags";
import type { RenameVars } from "@/audience/types/mutations";

const UNRESOLVED_TAG = "We couldn't resolve that tag. Refresh and try again.";

/**
 * Rename and delete flows for tags. Both target the stable tag id (renaming by
 * name would break list criteria that point at the id), resolved from
 * `tagIdByName`. Delete is two-step: a plain confirm, then "delete anyway"
 * once the server reports the lists the tag backs.
 */
export function useAudienceTagsActions(
  tagIdByName: ReadonlyMap<string, string>
) {
  const queryClient = useQueryClient();
  const [renameTarget, setRenameTarget] = useState<TagTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TagTarget | null>(null);
  const [backedLists, setBackedLists] = useState<TagBackedList[] | null>(null);

  const invalidateTags = () => {
    for (const queryKey of [AUDIENCE_TAGS_KEY, audienceKeys.tagCountsAll()]) {
      queryClient.invalidateQueries({ queryKey }).catch(() => undefined);
    }
  };

  const renameMutation = useMutation({
    mutationFn: (input: RenameVars) =>
      audienceService.renameTag(input.id, input.name),
    onSuccess: () => {
      setRenameTarget(null);
      toast.success("Tag renamed");
      invalidateTags();
    },
    onError: (e) => {
      const msg = e instanceof Error ? e.message : "";
      if (/TAG_NAME_TAKEN|already exists/i.test(msg)) {
        toast.error("A tag with that name already exists.");
        return;
      }
      toast.error(msg || "Couldn't rename tag");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (input: DeleteTagVars) =>
      audienceService.deleteTag(
        input.id,
        input.force ? { force: true } : undefined
      ),
    onSuccess: () => {
      setDeleteTarget(null);
      setBackedLists(null);
      toast.success("Tag deleted");
      invalidateTags();
      queryClient
        .invalidateQueries({ queryKey: AUDIENCE_SEGMENTS_KEY })
        .catch(() => undefined);
    },
    onError: (e) => {
      // The tag defines one or more lists: surface them and offer a forced
      // delete rather than silently failing or auto-retrying.
      if (e instanceof TagBacksListsError) {
        setBackedLists(e.lists);
        return;
      }
      toast.error(e instanceof Error ? e.message : "Couldn't delete tag");
    },
  });

  const startRename = useStableCallback((tag: string) => {
    const id = tagIdByName.get(tag);
    if (!id) {
      toast.error(UNRESOLVED_TAG);
      return;
    }
    setRenameTarget({ id, name: tag });
  });
  const startDelete = useStableCallback((tag: string) => {
    const id = tagIdByName.get(tag);
    if (!id) {
      toast.error(UNRESOLVED_TAG);
      return;
    }
    setBackedLists(null);
    setDeleteTarget({ id, name: tag });
  });
  const closeRename = useStableCallback(() => {
    if (!renameMutation.isPending) setRenameTarget(null);
  });
  const closeDelete = useStableCallback(() => {
    if (deleteMutation.isPending) return;
    setDeleteTarget(null);
    setBackedLists(null);
  });
  const submitRename = useStableCallback((name: string) => {
    if (renameTarget) renameMutation.mutate({ id: renameTarget.id, name });
  });
  const confirmDelete = useStableCallback((force: boolean) => {
    if (deleteTarget) {
      deleteMutation.mutate({ id: deleteTarget.id, force: force || undefined });
    }
  });

  return {
    renameTarget,
    deleteTarget,
    backedLists,
    renaming: renameMutation.isPending,
    deleting: deleteMutation.isPending,
    startRename,
    startDelete,
    closeRename,
    closeDelete,
    submitRename,
    confirmDelete,
  };
}
